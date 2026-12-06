import { addCategory, findCategoryByName } from '@/library/items'
import type { Library } from '@/library/schema'

/**
 * What a CategoryPicker holds: a category id, '' for uncategorized, or NEW_CATEGORY with a name for a new one. The
 * category is only created when the choice is used (resolveCategoryChoice), so cancelling leaves nothing behind.
 */

export const NEW_CATEGORY = '__new__'
export const UNCATEGORIZED = ''

/** A choice as a category id, adding the new category (or reusing one already named that). */
export function resolveCategoryChoice(library: Library, choice: string, newName: string): string | null {
  if (choice === UNCATEGORIZED) return null
  if (choice !== NEW_CATEGORY) return choice
  // A nameless category would make the library unreadable; there's nothing to make.
  if (newName.trim() === '') return null
  return (findCategoryByName(library, newName) ?? addCategory(library, newName)).id
}
