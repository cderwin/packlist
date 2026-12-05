import type { Category, Item, Library } from './schema'

/** Grouping things (items, or list entries) by their item's category, the way every list shows them. */

export interface CategoryGroup<T> {
  /** null: uncategorized. */
  category: Category | null
  members: T[]
}

/**
 * Group by category, in the library's category order with uncategorized last, leaving out empty groups. Within a
 * group, members are sorted by their item's name.
 */
export function groupByCategory<T>(
  library: Pick<Library, 'categories'>,
  members: readonly T[],
  itemOf: (member: T) => Item | undefined,
): CategoryGroup<T>[] {
  const groups = new Map<string | null, CategoryGroup<T>>(
    [...library.categories, null].map((category) => [category?.id ?? null, { category, members: [] }]),
  )
  for (const member of members) {
    const item = itemOf(member)
    if (!item) continue
    // An item whose category is gone (mid-edit) shows as uncategorized rather than vanishing.
    const group = groups.get(item.categoryId) ?? groups.get(null)!
    group.members.push(member)
  }
  const name = (member: T) => itemOf(member)?.name ?? ''
  return [...groups.values()]
    .filter((group) => group.members.length > 0)
    .map((group) => ({ ...group, members: group.members.sort((a, b) => name(a).localeCompare(name(b))) }))
}

/** Whether an item matches a search: every word appears in its name, notes or category. */
export function matchesSearch(item: Item, category: Category | undefined, query: string): boolean {
  const haystack = `${item.name} ${item.notes} ${category?.name ?? ''}`.toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word))
}
