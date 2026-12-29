import { newId } from './ids'
import { moveTo, type Placement } from './order'
import type { Category } from './schema'

/** Categories: adding, renaming, ordering and removing them, in whatever has a set of its own. */

/** Something with its own categories, in the order it shows them. */
export interface CategorySet {
  categories: Category[]
}

/** Something that sits in a category; null: uncategorized. */
export interface Categorized {
  categoryId: string | null
}

export function addCategory(set: CategorySet, name: string): Category {
  const category = { id: newId(), name: name.trim() }
  set.categories.push(category)
  return category
}

export function renameCategory(set: CategorySet, id: string, name: string): void {
  const category = set.categories.find((c) => c.id === id)
  if (category) category.name = name.trim()
}

/** The category with a name, ignoring case and surrounding spaces. */
export function findCategoryByName(set: CategorySet, name: string): Category | undefined {
  const key = name.trim().toLowerCase()
  return set.categories.find((category) => category.name.toLowerCase() === key)
}

/** Move a category up (-1) or down (+1) in the order they're shown in. */
export function moveCategory(set: CategorySet, id: string, offset: -1 | 1): void {
  const from = set.categories.findIndex((c) => c.id === id)
  const to = from + offset
  if (from < 0 || to < 0 || to >= set.categories.length) return
  const [category] = set.categories.splice(from, 1)
  set.categories.splice(to, 0, category!)
}

/** A category dragged into a new place in the category order, next to the category it was dropped beside. */
export function dropCategory(set: CategorySet, id: string, placement: Placement): void {
  moveTo(set.categories, (category) => category.id, id, placement)
}

/** Remove a category; those of the set's `members` that were in it become uncategorized. */
export function removeCategory(set: CategorySet, members: readonly Categorized[], id: string): void {
  set.categories = set.categories.filter((c) => c.id !== id)
  for (const member of members) {
    if (member.categoryId === id) member.categoryId = null
  }
}
