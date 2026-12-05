import { newId } from './ids'
import type { Library, ListBag, PackingList, Template, Trip } from './schema'

/** Templates and trips: creating them, and starting a trip from templates. */

export function createTemplate(library: Library, input: { name: string; description?: string }): Template {
  const template: Template = {
    id: newId(),
    name: input.name.trim(),
    description: input.description ?? '',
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
 * Combine templates into one list, as a new trip starts: every bag and every item from each of them, once. An item
 * on several takes the largest quantity, and the first bag one of them puts it in. Archived items are left out.
 * The result has new bag ids, so it shares nothing with the templates.
 */
export function mergeTemplates(library: Library, templates: readonly Template[]): PackingList {
  const archived = new Set(library.items.filter((item) => item.archived).map((item) => item.id))
  const bags = new Map<string, ListBag>()
  const entries = new Map<string, PackingList['entries'][number]>()
  for (const template of templates) {
    const bagIds = new Map<string, string>()
    for (const bag of template.bags) {
      const key = bagKey(bag)
      const merged = bags.get(key) ?? { ...bag, id: newId() }
      bags.set(key, merged)
      bagIds.set(bag.id, merged.id)
    }
    for (const entry of template.entries) {
      if (archived.has(entry.itemId)) continue
      const existing = entries.get(entry.itemId)
      if (existing) {
        existing.quantity = Math.max(existing.quantity, entry.quantity)
        existing.bagId ??= entry.bagId === null ? null : (bagIds.get(entry.bagId) ?? null)
      } else {
        const bagId = entry.bagId === null ? null : (bagIds.get(entry.bagId) ?? null)
        entries.set(entry.itemId, { itemId: entry.itemId, quantity: entry.quantity, bagId })
      }
    }
  }
  return { bags: [...bags.values()], entries: [...entries.values()] }
}

export interface TripInput {
  name: string
  startDate?: string | null
  endDate?: string | null
  notes?: string
  /** The templates to start from, in order (the first one's bag assignments win). */
  templateIds?: readonly string[]
}

/** Start a trip: a copy of its templates' merged list, with nothing packed yet. */
export function createTrip(library: Library, input: TripInput, now: Date = new Date()): Trip {
  const templateIds = [...(input.templateIds ?? [])]
  const templates = templateIds
    .map((id) => library.templates.find((template) => template.id === id))
    .filter((template) => template !== undefined)
  const { bags, entries } = mergeTemplates(library, templates)
  const trip: Trip = {
    id: newId(),
    name: input.name.trim(),
    startDate: input.startDate ?? null,
    endDate: input.endDate ?? null,
    notes: input.notes ?? '',
    templateIds: templates.map((template) => template.id),
    bags,
    entries: entries.map((entry) => ({ ...entry, packed: false })),
    createdAt: now.toISOString(),
  }
  library.trips.push(trip)
  return trip
}
