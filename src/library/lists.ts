import { newId } from './ids'
import { addItem, findItemByName } from './items'
import { moveTo, type Placement } from './order'
import type { Category, Item, Library, ListBag, PackingList, Template, TemplateEntry, Trip } from './schema'

/** Templates and trips: creating them, and starting a trip from templates. */

export function createTemplate(library: Library, input: { name: string; description?: string }): Template {
  const template: Template = {
    id: newId(),
    name: input.name.trim(),
    description: input.description ?? '',
    categories: [],
    bags: [],
    entries: [],
  }
  library.templates.push(template)
  return template
}

/** Two bags are the same bag when they're the same catalog bag, or ad hoc bags with the same name. */
function bagKey(bag: ListBag): string {
  return bag.kind === 'catalog' ? `catalog:${bag.itemId}` : `adhoc:${bag.name.trim().toLowerCase()}`
}

/**
 * Combine templates into one list, as a new trip starts: every category (by name), bag and item from each of them,
 * once. An item on several takes the largest quantity, and the first category and bag one of them puts it in.
 * Archived items are left out. The result has new category and bag ids, so it shares nothing with the templates.
 */
export function mergeTemplates(library: Library, templates: readonly Template[]): PackingList {
  const archived = new Set(library.items.filter((item) => item.archived).map((item) => item.id))
  const categories = new Map<string, Category>()
  const bags = new Map<string, ListBag>()
  const entries = new Map<string, PackingList['entries'][number]>()
  for (const template of templates) {
    const categoryIds = new Map<string, string>()
    for (const category of template.categories) {
      const key = category.name.trim().toLowerCase()
      const merged = categories.get(key) ?? { ...category, id: newId() }
      categories.set(key, merged)
      categoryIds.set(category.id, merged.id)
    }
    const bagIds = new Map<string, string>()
    for (const bag of template.bags) {
      const key = bagKey(bag)
      const merged = bags.get(key) ?? { ...bag, id: newId() }
      bags.set(key, merged)
      bagIds.set(bag.id, merged.id)
    }
    for (const entry of template.entries) {
      if (archived.has(entry.itemId)) continue
      const categoryId = entry.categoryId === null ? null : (categoryIds.get(entry.categoryId) ?? null)
      const bagId = entry.bagId === null ? null : (bagIds.get(entry.bagId) ?? null)
      const existing = entries.get(entry.itemId)
      if (existing) {
        existing.quantity = Math.max(existing.quantity, entry.quantity)
        existing.categoryId ??= categoryId
        existing.bagId ??= bagId
      } else {
        entries.set(entry.itemId, { itemId: entry.itemId, quantity: entry.quantity, categoryId, bagId })
      }
    }
  }
  return { categories: [...categories.values()], bags: [...bags.values()], entries: [...entries.values()] }
}

export interface TripInput {
  name: string
  startDate?: string | null
  endDate?: string | null
  notes?: string
  /** The templates to start from, in order (the first one's category and bag assignments win). */
  templateIds?: readonly string[]
}

/** Start a trip: a copy of its templates' merged list, with nothing packed yet. */
export function createTrip(library: Library, input: TripInput, now: Date = new Date()): Trip {
  const templateIds = [...(input.templateIds ?? [])]
  const templates = templateIds
    .map((id) => library.templates.find((template) => template.id === id))
    .filter((template) => template !== undefined)
  const { categories, bags, entries } = mergeTemplates(library, templates)
  const trip: Trip = {
    id: newId(),
    name: input.name.trim(),
    startDate: input.startDate ?? null,
    endDate: input.endDate ?? null,
    notes: input.notes ?? '',
    state: 'editing',
    templateIds: templates.map((template) => template.id),
    categories,
    bags,
    entries: entries.map((entry) => ({ ...entry, packed: false })),
    createdAt: now.toISOString(),
  }
  library.trips.push(trip)
  return trip
}

/** A template or a trip: the lists entries and bags are edited on. */
export type AnyList = Template | Trip

export function isTrip(list: AnyList): list is Trip {
  return 'createdAt' in list
}

function entryOf(list: AnyList, itemId: string) {
  return list.entries.find((entry) => entry.itemId === itemId)
}

/** The id, if it's one of the list's own categories or bags; else null (a choice made before it was removed). */
function ownId(own: readonly { id: string }[], id: string | null | undefined): string | null {
  return own.some((candidate) => candidate.id === id) ? id! : null
}

/** Where a new entry goes: which of the list's categories and bags. */
export interface EntryPlace {
  categoryId?: string | null
  bagId?: string | null
}

/** Put an item on a list (once: an item already on it is left as it is). */
export function addEntry(list: AnyList, itemId: string, options: EntryPlace & { quantity?: number } = {}): void {
  if (entryOf(list, itemId)) return
  const entry = {
    itemId,
    quantity: options.quantity ?? 1,
    categoryId: ownId(list.categories, options.categoryId),
    bagId: ownId(list.bags, options.bagId),
  }
  if (isTrip(list)) list.entries.push({ ...entry, packed: false })
  else list.entries.push(entry)
}

/**
 * Put an item on a list by name, as typed into a list: the inventory's item with that name, or else a new one,
 * uncategorized in the inventory (`categoryId` is the list's). Says which happened, and whether it was on the list
 * already (then it's left as it was).
 */
export function addItemByName(
  library: Library,
  list: AnyList,
  name: string,
  options: EntryPlace = {},
): { item: Item; created: boolean; alreadyListed: boolean } {
  const existing = findItemByName(library, name)
  const item = existing ?? addItem(library, { name })
  const alreadyListed = list.entries.some((entry) => entry.itemId === item.id)
  addEntry(list, item.id, options)
  return { item, created: !existing, alreadyListed }
}

export function removeEntry(list: AnyList, itemId: string): void {
  const index = list.entries.findIndex((entry) => entry.itemId === itemId)
  if (index >= 0) list.entries.splice(index, 1)
}

export function setQuantity(list: AnyList, itemId: string, quantity: number): void {
  const entry = entryOf(list, itemId)
  if (entry) entry.quantity = Math.max(0, Math.round(quantity))
}

export function setEntryBag(list: AnyList, itemId: string, bagId: string | null): void {
  const entry = entryOf(list, itemId)
  if (entry && (bagId === null || list.bags.some((bag) => bag.id === bagId))) entry.bagId = bagId
}

export function setEntryCategory(list: AnyList, itemId: string, categoryId: string | null): void {
  const entry = entryOf(list, itemId)
  if (entry && (categoryId === null || list.categories.some((c) => c.id === categoryId))) entry.categoryId = categoryId
}

/** Where an entry was dragged to: one of the list's bags (when it's grouped by bag) or categories (by category). */
export type EntryGroup = { bagId: string | null } | { categoryId: string | null }

/** An entry dragged into a group, next to the entries it was dropped beside. */
export function dropEntry(list: AnyList, itemId: string, group: EntryGroup, placement: Placement): void {
  if ('bagId' in group) setEntryBag(list, itemId, group.bagId)
  else setEntryCategory(list, itemId, group.categoryId)
  // Trip entries are template entries plus `packed`; moving them around keeps them whole.
  moveTo(list.entries as TemplateEntry[], (entry) => entry.itemId, itemId, placement)
}

/**
 * Replace one item on a list with another (one pair of skis for another), keeping its place: quantity, category and
 * bag. On a trip the new item starts unpacked. If the other item is already on the list, the two entries become one.
 */
export function swapItem(list: AnyList, fromItemId: string, toItemId: string): void {
  const from = entryOf(list, fromItemId)
  if (!from || fromItemId === toItemId) return
  const to = entryOf(list, toItemId)
  if (to) {
    to.quantity = Math.max(to.quantity, from.quantity)
    to.categoryId ??= from.categoryId
    to.bagId ??= from.bagId
    removeEntry(list, fromItemId)
    return
  }
  from.itemId = toItemId
  if ('packed' in from) from.packed = false
}

/** Add a bag to a list: one of the inventory's bags (once), or an ad hoc one by name. Returns the list's bag. */
export function addBag(list: AnyList, bag: { itemId: string } | { name: string }): ListBag {
  if ('itemId' in bag) {
    const existing = list.bags.find((b) => b.kind === 'catalog' && b.itemId === bag.itemId)
    if (existing) return existing
    const added: ListBag = { kind: 'catalog', id: newId(), itemId: bag.itemId }
    list.bags.push(added)
    return added
  }
  const added: ListBag = { kind: 'adhoc', id: newId(), name: bag.name.trim() }
  list.bags.push(added)
  return added
}

export function renameBag(list: AnyList, bagId: string, name: string): void {
  const bag = list.bags.find((b) => b.id === bagId)
  if (bag?.kind === 'adhoc' && name.trim() !== '') bag.name = name.trim()
}

/** Remove a bag from a list; what was in it stays on the list, in no bag. */
export function removeBag(list: AnyList, bagId: string): void {
  list.bags = list.bags.filter((bag) => bag.id !== bagId)
  for (const entry of list.entries) {
    if (entry.bagId === bagId) entry.bagId = null
  }
}

/** A list bag's name: its inventory item's for a catalog bag. */
export function bagName(library: Pick<Library, 'items'>, bag: ListBag): string {
  if (bag.kind === 'adhoc') return bag.name
  return library.items.find((item) => item.id === bag.itemId)?.name ?? 'Missing bag'
}

export function updateTemplate(library: Library, id: string, changes: { name?: string; description?: string }): void {
  const template = library.templates.find((t) => t.id === id)
  if (!template) return
  if (changes.name !== undefined && changes.name.trim() !== '') template.name = changes.name.trim()
  if (changes.description !== undefined) template.description = changes.description.trim()
}

/** A copy of a template, with its own category and bag ids. */
export function duplicateTemplate(library: Library, id: string, name?: string): Template | undefined {
  const source = library.templates.find((t) => t.id === id)
  if (!source) return undefined
  const copy = createTemplate(library, { name: name ?? `${source.name} (copy)`, description: source.description })
  Object.assign(copy, copyList(source))
  return copy
}

/**
 * A list's categories, bags and entries with new category and bag ids, so the copy shares nothing with it. Trips'
 * packed marks are dropped.
 */
export function copyList(list: AnyList): PackingList {
  const ids = new Map([...list.categories, ...list.bags].map(({ id }) => [id, newId()]))
  return {
    categories: list.categories.map((category) => ({ ...category, id: ids.get(category.id)! })),
    bags: list.bags.map((bag) => ({ ...bag, id: ids.get(bag.id)! })),
    entries: list.entries.map(({ itemId, quantity, categoryId, bagId }) => ({
      itemId,
      quantity,
      categoryId: categoryId === null ? null : (ids.get(categoryId) ?? null),
      bagId: bagId === null ? null : (ids.get(bagId) ?? null),
    })),
  }
}

/** Delete a template. Trips started from it are copies, so they stay; they just stop pointing to it. */
export function deleteTemplate(library: Library, id: string): void {
  library.templates = library.templates.filter((t) => t.id !== id)
  for (const trip of library.trips) trip.templateIds = trip.templateIds.filter((templateId) => templateId !== id)
}
