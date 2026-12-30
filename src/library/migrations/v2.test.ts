import { describe, expect, it } from 'vitest'
import { LIBRARY_VERSION } from '../schema'
import { parseLibrary } from '../storage'

const item = (id: string, name: string, categoryId: string | null) => ({
  id, name, categoryId, weightG: null, notes: '',
  isBag: false, worn: false, consumable: false, chargeable: false, archived: false,
})

// A real version-2 document, as v2 stored it.
const V2_DOCUMENT = {
  version: 2,
  categories: [
    { id: 'c1', name: 'Clothes' },
    { id: 'c2', name: 'Food' },
    { id: 'c3', name: 'Tech' },
  ],
  items: [item('i1', 'Crampons', 'c3'), item('i2', 'Shell', 'c1'), item('i3', 'Tape', null)],
  templates: [
    {
      id: 't1',
      name: 'Glacier',
      description: '',
      bags: [{ kind: 'adhoc', id: 'b1', name: 'Pack' }],
      entries: [
        { itemId: 'i1', quantity: 1, bagId: 'b1' },
        { itemId: 'i2', quantity: 2, bagId: null },
        { itemId: 'i3', quantity: 1, bagId: null },
      ],
    },
  ],
  trips: [
    {
      id: 'r1',
      name: 'Baker',
      startDate: null,
      endDate: null,
      notes: '',
      templateIds: ['t1'],
      bags: [],
      entries: [{ itemId: 'i1', quantity: 1, bagId: null, packed: true }],
      createdAt: '2026-12-04T12:00:00.000Z',
    },
  ],
}

describe('migration from version 2', () => {
  const library = parseLibrary(JSON.stringify(V2_DOCUMENT))
  const [template, trip] = [library.templates[0]!, library.trips[0]!]

  it('gives each list the categories its items were in, in the same order', () => {
    expect(library.version).toBe(LIBRARY_VERSION)
    expect(template.categories.map((c) => c.name)).toEqual(['Clothes', 'Tech'])
    expect(trip.categories.map((c) => c.name)).toEqual(['Tech'])
    const [clothes, tech] = template.categories
    expect(template.entries.map((entry) => entry.categoryId)).toEqual([tech!.id, clothes!.id, null])
    expect(trip.entries).toEqual([{ ...V2_DOCUMENT.trips[0]!.entries[0], categoryId: trip.categories[0]!.id }])
  })

  it('gives the copies ids of their own', () => {
    const ids = [library, template, trip].flatMap((set) => set.categories.map((c) => c.id))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('leaves the inventory as it was', () => {
    expect(library.categories).toEqual(V2_DOCUMENT.categories)
    expect(library.items).toEqual(V2_DOCUMENT.items)
  })
})
