import { addCategory } from './categories'
import { addItem, type ItemInput } from './items'
import { emptyLibrary, type KeyValueStorage } from './storage'
import type { Library } from './schema'

/** Helpers for the library's tests. */

/** A library with the given items, all in one "Gear" category unless they say otherwise. */
export function libraryWith(...inputs: ItemInput[]): Library {
  const library = emptyLibrary()
  const category = addCategory(library, 'Gear')
  for (const input of inputs) addItem(library, { categoryId: category.id, ...input })
  return library
}

/** An item's id by name. */
export function idOf(library: Library, name: string): string {
  const item = library.items.find((i) => i.name === name)
  if (!item) throw new Error(`No item named ${name}`)
  return item.id
}

/** In-memory storage. */
export function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  }
}
