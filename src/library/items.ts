import { newId } from './ids'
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
    archived: false,
  }
  library.items.push(item)
  return item
}

export function updateItem(library: Library, id: string, changes: Partial<Omit<Item, 'id'>>): void {
  const item = library.items.find((i) => i.id === id)
  if (item) Object.assign(item, changes)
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
