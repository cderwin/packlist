import { newId } from '../ids'
import type { StoredDocument } from './index'

type Doc = Record<string, unknown>

/**
 * Version 2 → 3: templates and trips get categories of their own, independent of the inventory's. Each starts with
 * copies of the inventory categories its items were in, in the same order, so every list looks as it did.
 */
export function v2(document: StoredDocument): StoredDocument {
  const { categories, items } = document
  // Not a readable version-2 document: validation says what's wrong with it.
  if (!Array.isArray(categories) || !Array.isArray(items)) return { ...document, version: 3 }
  const categoryOf = new Map(items.map((item: Doc) => [item['id'], item['categoryId']]))

  const migrateList = (list: Doc): Doc => {
    if (!Array.isArray(list['entries'])) return list
    const entries: Doc[] = list['entries']
    const used = new Set(entries.map((entry) => categoryOf.get(entry['itemId'])))
    const copies = new Map(
      categories
        .filter((category: Doc) => used.has(category['id']))
        .map((category: Doc) => [category['id'], { ...category, id: newId() }]),
    )
    return {
      ...list,
      categories: [...copies.values()],
      entries: entries.map((entry) => ({
        ...entry,
        categoryId: copies.get(categoryOf.get(entry['itemId']))?.id ?? null,
      })),
    }
  }
  const migrateLists = (lists: unknown) => (Array.isArray(lists) ? lists.map(migrateList) : lists)

  return {
    ...document,
    version: 3,
    templates: migrateLists(document['templates']),
    trips: migrateLists(document['trips']),
  }
}
