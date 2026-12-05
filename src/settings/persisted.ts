import { ref, watch, type Ref } from 'vue'

/**
 * A per-device preference: a ref kept in localStorage under `key`, limited to `allowed` values (anything else
 * stored falls back to `fallback`). Blocked storage just means it isn't remembered.
 */
export function persistedChoice<T extends string>(key: string, allowed: readonly T[], fallback: T): Ref<T> {
  let initial = fallback
  try {
    initial = allowed.find((value) => value === localStorage.getItem(key)) ?? fallback
  } catch {
    // blocked storage: the fallback applies
  }
  const choice = ref(initial) as Ref<T>
  watch(choice, (value) => {
    try {
      localStorage.setItem(key, value)
    } catch {
      // Not persisted; it still applies to this page.
    }
  })
  return choice
}
