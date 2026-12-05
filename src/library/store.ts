import { reactive, readonly, ref, watch } from 'vue'
import type { Library } from './schema'
import { emptyLibrary, loadLibrary, parseLibrary, serializeLibrary, STORAGE_KEY, type KeyValueStorage } from './storage'

/**
 * The app's library: loaded from browser storage once, then saved back on every change. Components read `library`
 * and change it through the operations in ./items and ./lists. Other tabs' saves are picked up too.
 */

function browserStorage(): KeyValueStorage | null {
  try {
    const storage = window.localStorage
    storage.getItem(STORAGE_KEY)
    return storage
  } catch {
    return null // blocked storage (some private modes)
  }
}

const storage = browserStorage()
const loaded = storage ? loadLibrary(storage) : null

export const library = reactive<Library>(loaded?.library ?? emptyLibrary())

const error = ref<string | null>(
  loaded ? loaded.error : 'Browser storage is unavailable, so nothing you do here will be kept.',
)

/** A problem with storage worth telling the user about (unreadable saved data, failed saves); null when all's well. */
export const storageError = readonly(error)

export function dismissStorageError(): void {
  error.value = null
}

// The last JSON written or read, so a change from another tab isn't saved straight back.
let lastSaved = storage?.getItem(STORAGE_KEY) ?? null

watch(
  library,
  () => {
    if (!storage) return
    const json = serializeLibrary(library)
    if (json === lastSaved) return
    try {
      storage.setItem(STORAGE_KEY, json)
      lastSaved = json
    } catch {
      error.value = 'Your changes couldn’t be saved (browser storage may be full). Export your data to keep a copy.'
    }
  },
  { deep: true },
)

/** Replace everything (an imported file, or another tab's save). */
export function replaceLibrary(next: Library): void {
  Object.assign(library, next)
}

window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY || event.newValue === null || event.newValue === lastSaved) return
  try {
    const next = parseLibrary(event.newValue)
    lastSaved = event.newValue
    replaceLibrary(next)
  } catch {
    // Another tab wrote something unreadable; keep what's here; this tab's next save restores it.
  }
})
