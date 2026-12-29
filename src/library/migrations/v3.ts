import type { StoredDocument } from './index'

type Doc = Record<string, unknown>

/** Version 3 → 4: trips gain `state`. One with anything packed is being packed; the rest are still being edited. */
export function v3(document: StoredDocument): StoredDocument {
  const trips = document['trips']
  return {
    ...document,
    version: 4,
    trips: Array.isArray(trips)
      ? trips.map((trip: Doc) => {
          const entries = trip['entries']
          const packing = Array.isArray(entries) && entries.some((entry: Doc) => entry['packed'] === true)
          return { ...trip, state: packing ? 'packing' : 'editing' }
        })
      : trips,
  }
}
