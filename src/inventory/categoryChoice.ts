import { addCategory, findCategoryByName } from '@/library/items'
import type { Library } from '@/library/schema'

/**
 * What a CategoryPicker holds: a category id, '' for uncategorized, or NEW_CATEGORY with a name for a new one. The
 * category is only created when the choice is used (resolveCategoryChoice), so cancelling leaves nothing behind.
 */

export const NEW_CATEGORY = '__new__'
export const UNCATEGORIZED = ''

/** Why a choice can't be used yet, for people; null when it can. */
export function categoryChoiceError(choice: string, newName: string): string | null {
  return choice === NEW_CATEGORY && newName.trim() === '' ? 'Name the new category' : null
}

/** A choice as a category id, adding the new category (or reusing one already named that). */
export function resolveCategoryChoice(library: Library, choice: string, newName: string): string | null {
  if (choice === UNCATEGORIZED) return null
  if (choice !== NEW_CATEGORY) return choice
  return (findCategoryByName(library, newName) ?? addCategory(library, newName)).id
}
