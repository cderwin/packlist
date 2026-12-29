import { ref } from 'vue'
import { resolveCategoryChoice, UNCATEGORIZED } from '@/inventory/categoryChoice'
import type { AnyList } from '@/library/lists'

/** Choosing which of a list's categories new entries go in, remembered between adds (for a CategoryPicker). */
export function useEntryCategory(list: () => AnyList) {
  const choice = ref(UNCATEGORIZED)
  const newName = ref('')

  /** The choice as a category id, making the category if it's new; from then on it's chosen like any other. */
  function use(): string | null {
    const id = resolveCategoryChoice(list(), choice.value, newName.value)
    choice.value = id ?? UNCATEGORIZED
    newName.value = ''
    return id
  }

  return { choice, newName, use }
}
