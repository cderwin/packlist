import type { Category, Item, Library, ListBag } from './schema'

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

export interface BagGroup<T> {
  /** null: not in a bag. */
  bag: ListBag | null
  members: T[]
}

/**
 * Group a list's entries by bag, in the list's bag order with "not in a bag" last. Empty bags are kept (so there's
 * somewhere to move things), but an empty "not in a bag" group isn't. Within a bag, entries follow category order,
 * then name.
 */
export function groupByBag<T extends { bagId: string | null }>(
  library: Pick<Library, 'categories'>,
  bags: readonly ListBag[],
  members: readonly T[],
  itemOf: (member: T) => Item | undefined,
): BagGroup<T>[] {
  const categoryOrder = new Map(library.categories.map((category, index) => [category.id, index]))
  const rank = (member: T) => {
    const item = itemOf(member)
    return item?.categoryId == null ? Infinity : (categoryOrder.get(item.categoryId) ?? Infinity)
  }
  const byBag = new Map<string | null, T[]>([...bags.map((bag) => [bag.id, []] as [string, T[]]), [null, []]])
  for (const member of members) (byBag.get(member.bagId) ?? byBag.get(null)!).push(member)
  const sort = (group: T[]) =>
    group.sort((a, b) => rank(a) - rank(b) || (itemOf(a)?.name ?? '').localeCompare(itemOf(b)?.name ?? ''))
  return [
    ...bags.map((bag) => ({ bag, members: sort(byBag.get(bag.id)!) })),
    { bag: null, members: sort(byBag.get(null)!) },
  ].filter((group) => group.bag !== null || group.members.length > 0)
}
