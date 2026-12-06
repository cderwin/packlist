import { newId } from './ids'
import { moveTo, type Placement } from './order'
import type { Category, Item, Library, Template, Trip } from './schema'

/** Categories and inventory items: adding, editing and removing them. */

export function addCategory(library: Library, name: string): Category {
  const category = { id: newId(), name: name.trim() }
  library.categories.push(category)
  return category
}

export function renameCategory(library: Library, id: string, name: string): void {
  const category = library.categories.find((c) => c.id === id)
  if (category) category.name = name.trim()
}

/** The category with a name, ignoring case and surrounding spaces. */
export function findCategoryByName(library: Pick<Library, 'categories'>, name: string): Category | undefined {
  const key = name.trim().toLowerCase()
  return library.categories.find((category) => category.name.toLowerCase() === key)
}

/** Move a category up (-1) or down (+1) in the order lists show them in. */
export function moveCategory(library: Library, id: string, offset: -1 | 1): void {
  const from = library.categories.findIndex((c) => c.id === id)
  const to = from + offset
  if (from < 0 || to < 0 || to >= library.categories.length) return
  const [category] = library.categories.splice(from, 1)
  library.categories.splice(to, 0, category!)
}

/** A category dragged into a new place in the category order, next to the category it was dropped beside. */
export function dropCategory(library: Library, id: string, placement: Placement): void {
  moveTo(library.categories, (category) => category.id, id, placement)
}

/** Remove a category; its items become uncategorized. */
export function removeCategory(library: Library, id: string): void {
  library.categories = library.categories.filter((c) => c.id !== id)
  for (const item of library.items) {
    if (item.categoryId === id) item.categoryId = null
  }
}

/** What a new item needs: a name, and anything else that isn't the default (uncategorized, weight unknown). */
export type ItemInput = Pick<Item, 'name'> & Partial<Omit<Item, 'id' | 'name' | 'archived'>>

export function addItem(library: Library, input: ItemInput): Item {
  const item: Item = {
    id: newId(),
    name: input.name.trim(),
    categoryId: input.categoryId ?? null,
    weightG: input.weightG ?? null,
    notes: input.notes ?? '',
    isBag: input.isBag ?? false,
    worn: input.worn ?? false,
    consumable: input.consumable ?? false,
    chargeable: input.chargeable ?? false,
    archived: false,
  }
  library.items.push(item)
  return item
}

/** The inventory's item with a name (ignoring case and surrounding spaces), leaving out archived ones. */
export function findItemByName(library: Pick<Library, 'items'>, name: string): Item | undefined {
  const key = name.trim().toLowerCase()
  return library.items.find((item) => !item.archived && item.name.toLowerCase() === key)
}

export function updateItem(library: Library, id: string, changes: Partial<Omit<Item, 'id'>>): void {
  const item = library.items.find((i) => i.id === id)
  if (item) Object.assign(item, changes)
}

/**
 * An item dragged in the inventory: into a category (null: uncategorized), next to the items it was dropped beside.
 * The inventory's order is the order its items are shown in, within each category.
 */
export function dropItem(library: Library, id: string, categoryId: string | null, placement: Placement): void {
  updateItem(library, id, { categoryId })
  moveTo(library.items, (item) => item.id, id, placement)
}

/** The templates and trips that use an item, as an entry or (for a bag) as one of their bags. */
export function itemUsage(library: Library, id: string): { templates: Template[]; trips: Trip[] } {
  const uses = (list: Template | Trip) =>
    list.entries.some((entry) => entry.itemId === id) ||
    list.bags.some((bag) => bag.kind === 'catalog' && bag.itemId === id)
  return { templates: library.templates.filter(uses), trips: library.trips.filter(uses) }
}

/**
 * Remove an item from the inventory. One that no list uses is deleted; one that lists still use is archived instead,
 * so they keep showing it (and past trips stay as they were).
 */
export function removeItem(library: Library, id: string): 'deleted' | 'archived' {
  const usage = itemUsage(library, id)
  if (usage.templates.length > 0 || usage.trips.length > 0) {
    updateItem(library, id, { archived: true })
    return 'archived'
  }
  library.items = library.items.filter((i) => i.id !== id)
  return 'deleted'
}
