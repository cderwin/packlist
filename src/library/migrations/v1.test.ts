import { describe, expect, it } from 'vitest'
import { LIBRARY_VERSION } from '../schema'
import { parseLibrary } from '../storage'

// A real version-1 document, as v1 stored it.
const V1_DOCUMENT = {
  version: 1,
  categories: [{ id: 'c1', name: 'Electronics' }],
  items: [
    {
      id: 'i1',
      name: 'Headlamp',
      categoryId: 'c1',
      weightG: 80,
      notes: '',
      isBag: false,
      worn: false,
      consumable: false,
      archived: false,
    },
  ],
  templates: [],
  trips: [],
}

describe('migration from version 1', () => {
  it('marks every item not chargeable', () => {
    const library = parseLibrary(JSON.stringify(V1_DOCUMENT))
    expect(library.version).toBe(LIBRARY_VERSION)
    expect(library.items).toEqual([{ ...V1_DOCUMENT.items[0], chargeable: false }])
  })
})
