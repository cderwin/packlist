import type { StoredDocument } from './index'

/** Version 1 → 2: items gain `chargeable` (needs charging before a trip). No existing item is. */
export function v1(document: StoredDocument): StoredDocument {
  const items = document['items']
  return {
    ...document,
    version: 2,
    items: Array.isArray(items) ? items.map((item: Record<string, unknown>) => ({ ...item, chargeable: false })) : items,
  }
}
