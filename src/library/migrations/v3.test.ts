import { describe, expect, it } from 'vitest'
import { LIBRARY_VERSION } from '../schema'
import { parseLibrary } from '../storage'

const trip = (id: string, packed: boolean) => ({
  id,
  name: id,
  startDate: null,
  endDate: null,
  notes: '',
  templateIds: [],
  categories: [],
  bags: [],
  entries: [{ itemId: 'i1', quantity: 1, categoryId: null, bagId: null, packed }],
  createdAt: '2026-12-04T12:00:00.000Z',
})

// A real version-3 document, as v3 stored it.
const V3_DOCUMENT = {
  version: 3,
  categories: [],
  items: [
    {
      id: 'i1', name: 'Headlamp', categoryId: null, weightG: 80, notes: '',
      isBag: false, worn: false, consumable: false, chargeable: true, archived: false,
    },
  ],
  templates: [],
  trips: [trip('Planned', false), trip('Under way', true)],
}

describe('migration from version 3', () => {
  it('has trips with anything packed being packed, and the rest edited', () => {
    const library = parseLibrary(JSON.stringify(V3_DOCUMENT))
    expect(library.version).toBe(LIBRARY_VERSION)
    expect(library.trips).toEqual([
      { ...V3_DOCUMENT.trips[0], state: 'editing' },
      { ...V3_DOCUMENT.trips[1], state: 'packing' },
    ])
  })
})
