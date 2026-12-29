import type { Categorized } from './categories'
import type { Category, Item, ListBag } from './schema'

/** Grouping things (items, or list entries) by category or bag, the way every list shows them. */

export interface CategoryGroup<T> {
  /** null: uncategorized. */
  category: Category | null
  members: T[]
}

/**
 * Group by category, in the categories' order with uncategorized last. Empty groups are left out, unless
 * `keepEmpty` (so there's somewhere to move things); an empty uncategorized group always is. Within a group, members
 * keep their order (the order they've been dragged into).
 */
export function groupByCategory<T extends Categorized>(
  categories: readonly Category[],
  members: readonly T[],
  options: { keepEmpty?: boolean } = {},
): CategoryGroup<T>[] {
  const groups = new Map<string | null, CategoryGroup<T>>(
    [...categories, null].map((category) => [category?.id ?? null, { category, members: [] }]),
  )
  for (const member of members) {
    // One whose category is gone (mid-edit) shows as uncategorized rather than vanishing.
    const group = groups.get(member.categoryId) ?? groups.get(null)!
    group.members.push(member)
  }
  return [...groups.values()].filter(
    (group) => group.members.length > 0 || (options.keepEmpty === true && group.category !== null),
  )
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
 * somewhere to move things), but an empty "not in a bag" group isn't. Within a bag, entries keep their order.
 */
export function groupByBag<T extends { bagId: string | null }>(
  bags: readonly ListBag[],
  members: readonly T[],
): BagGroup<T>[] {
  const byBag = new Map<string | null, T[]>([...bags.map((bag) => [bag.id, []] as [string, T[]]), [null, []]])
  for (const member of members) (byBag.get(member.bagId) ?? byBag.get(null)!).push(member)
  return [
    ...bags.map((bag) => ({ bag, members: byBag.get(bag.id)! })),
    { bag: null, members: byBag.get(null)! },
  ].filter((group) => group.bag !== null || group.members.length > 0)
}
