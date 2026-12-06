/**
 * Recent picks of a dropdown, by the name it remembers them under (SuggestConfig.recent), kept in the browser. They
 * only order suggestions, so they live outside the library (and its export).
 */

const MAX = 10
const key = (name: string) => `packlistRecent:${name}`

export function recentPicks(name: string, storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage): string[] {
  try {
    const stored: unknown = JSON.parse(storage.getItem(key(name)) ?? '[]')
    return Array.isArray(stored) ? stored.filter((value): value is string => typeof value === 'string') : []
  } catch {
    return []
  }
}

export function rememberPick(name: string, value: string, storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage): void {
  const picks = [value, ...recentPicks(name, storage).filter((other) => other !== value)].slice(0, MAX)
  try {
    storage.setItem(key(name), JSON.stringify(picks))
  } catch {
    // Storage full or blocked: suggestions just won't remember this pick.
  }
}
