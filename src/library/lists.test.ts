import { describe, expect, it } from 'vitest'
import { addCategory } from './categories'
import { updateItem } from './items'
import {
  addBag,
  addEntry,
  addItemByName,
  dropEntry,
  bagName,
  createTemplate,
  createTrip,
  deleteTemplate,
  duplicateTemplate,
  mergeTemplates,
  removeBag,
  renameBag,
  setEntryBag,
  setQuantity,
  swapItem,
  updateTemplate,
} from './lists'
import { parseLibrary, serializeLibrary } from './storage'
import { idOf, libraryWith } from './testing'

function setup() {
  const library = libraryWith(
    { name: 'Hyperlite 55', isBag: true, weightG: 900 },
    { name: 'Beacon', weightG: 230 },
    { name: 'Ski socks', weightG: 80 },
    { name: 'Crampons', weightG: 700 },
  )
  const pack = idOf(library, 'Hyperlite 55')
  const ski = createTemplate(library, { name: 'Ski day' })
  ski.bags.push({ kind: 'catalog', id: 'ski-pack', itemId: pack }, { kind: 'adhoc', id: 'ski-boot', name: 'Boot bag' })
  ski.entries.push(
    { itemId: idOf(library, 'Beacon'), quantity: 1, bagId: 'ski-boot' },
    { itemId: idOf(library, 'Ski socks'), quantity: 1, bagId: null },
  )
  const glacier = createTemplate(library, { name: 'Glacier' })
  glacier.bags.push({ kind: 'catalog', id: 'gl-pack', itemId: pack }, { kind: 'adhoc', id: 'gl-boot', name: 'boot bag ' })
  glacier.entries.push(
    { itemId: idOf(library, 'Ski socks'), quantity: 2, bagId: 'gl-pack' },
    { itemId: idOf(library, 'Crampons'), quantity: 1, bagId: 'gl-pack' },
  )
  return { library, ski, glacier }
}

describe('mergeTemplates', () => {
  it('lists each bag and item once', () => {
    const { library, ski, glacier } = setup()
    const merged = mergeTemplates(library, [ski, glacier])
    expect(merged.bags).toHaveLength(2) // the same catalog pack, and "Boot bag" / "boot bag "
    expect(merged.entries.map((e) => e.itemId)).toEqual(['Beacon', 'Ski socks', 'Crampons'].map((n) => idOf(library, n)))
  })

  it('takes the largest quantity, and the first bag an item is put in', () => {
    const { library, ski, glacier } = setup()
    const merged = mergeTemplates(library, [ski, glacier])
    const socks = merged.entries.find((e) => e.itemId === idOf(library, 'Ski socks'))
    const pack = merged.bags.find((b) => b.kind === 'catalog')
    expect(socks).toEqual({ itemId: idOf(library, 'Ski socks'), quantity: 2, bagId: pack?.id })
  })

  it('gives bags new ids that its entries point to', () => {
    const { library, ski, glacier } = setup()
    const merged = mergeTemplates(library, [ski, glacier])
    const bagIds = new Set(merged.bags.map((b) => b.id))
    expect([...bagIds].some((id) => ['ski-pack', 'ski-boot', 'gl-pack', 'gl-boot'].includes(id))).toBe(false)
    for (const entry of merged.entries) if (entry.bagId !== null) expect(bagIds.has(entry.bagId)).toBe(true)
  })

  it('leaves out archived items', () => {
    const { library, ski, glacier } = setup()
    updateItem(library, idOf(library, 'Crampons'), { archived: true })
    const merged = mergeTemplates(library, [ski, glacier])
    expect(merged.entries.map((e) => e.itemId)).not.toContain(idOf(library, 'Crampons'))
  })
})

describe('createTrip', () => {
  it('copies its templates, with nothing packed', () => {
    const { library, ski, glacier } = setup()
    const trip = createTrip(
      library,
      { name: ' Baker ', startDate: '2027-01-09', templateIds: [ski.id, 'gone', glacier.id] },
      new Date('2026-12-04T12:00:00Z'),
    )
    expect(trip).toMatchObject({
      name: 'Baker',
      startDate: '2027-01-09',
      endDate: null,
      templateIds: [ski.id, glacier.id],
      createdAt: '2026-12-04T12:00:00.000Z',
    })
    expect(trip.entries).toHaveLength(3)
    expect(trip.entries.every((e) => !e.packed)).toBe(true)
    trip.entries[0]!.quantity = 5
    expect(ski.entries[0]?.quantity).toBe(1)
  })

  it('can start empty', () => {
    const { library } = setup()
    expect(createTrip(library, { name: 'Overnight' })).toMatchObject({ bags: [], entries: [], templateIds: [] })
  })
})

describe('editing a list', () => {
  it('adds an item once, unpacked on a trip', () => {
    const { library, ski } = setup()
    const trip = createTrip(library, { name: 'Baker' })
    const crampons = idOf(library, 'Crampons')
    addEntry(trip, crampons, { quantity: 2 })
    addEntry(trip, crampons)
    addEntry(ski, crampons)
    expect(trip.entries).toEqual([{ itemId: crampons, quantity: 2, bagId: null, packed: false }])
    expect(ski.entries.at(-1)).toEqual({ itemId: crampons, quantity: 1, bagId: null })
  })

  it('swaps an item, keeping its quantity and bag', () => {
    const { library, glacier } = setup()
    const [socks, beacon] = [idOf(library, 'Ski socks'), idOf(library, 'Beacon')]
    swapItem(glacier, socks, beacon)
    expect(glacier.entries[0]).toEqual({ itemId: beacon, quantity: 2, bagId: 'gl-pack' })
  })

  it('merges a swap into an entry already on the list', () => {
    const { library, glacier } = setup()
    const [socks, crampons] = [idOf(library, 'Ski socks'), idOf(library, 'Crampons')]
    swapItem(glacier, crampons, socks)
    expect(glacier.entries).toEqual([{ itemId: socks, quantity: 2, bagId: 'gl-pack' }])
  })

  it('unpacks a swapped item on a trip', () => {
    const { library, ski } = setup()
    const trip = createTrip(library, { name: 'Baker', templateIds: [ski.id] })
    trip.entries[0]!.packed = true
    swapItem(trip, trip.entries[0]!.itemId, idOf(library, 'Crampons'))
    expect(trip.entries[0]).toMatchObject({ itemId: idOf(library, 'Crampons'), packed: false })
  })

  it('removes a bag, leaving its items in no bag', () => {
    const { glacier } = setup()
    removeBag(glacier, 'gl-pack')
    expect(glacier.bags.map((b) => b.id)).toEqual(['gl-boot'])
    expect(glacier.entries.every((e) => e.bagId === null)).toBe(true)
  })

  it('adds a catalog bag once, and names bags', () => {
    const { library, ski } = setup()
    const pack = idOf(library, 'Hyperlite 55')
    expect(addBag(ski, { itemId: pack }).id).toBe('ski-pack')
    const duffel = addBag(ski, { name: ' Duffel ' })
    renameBag(ski, duffel.id, 'Big duffel')
    expect(ski.bags.map((bag) => bagName(library, bag))).toEqual(['Hyperlite 55', 'Boot bag', 'Big duffel'])
  })

  it('only puts entries in the list’s own bags', () => {
    const { library, ski } = setup()
    setEntryBag(ski, idOf(library, 'Beacon'), 'gl-pack')
    expect(ski.entries[0]?.bagId).toBe('ski-boot')
    setQuantity(ski, idOf(library, 'Beacon'), -3)
    expect(ski.entries[0]?.quantity).toBe(0)
  })
})

describe('managing templates', () => {
  it('duplicates a template with its own bag ids', () => {
    const { library, glacier } = setup()
    const copy = duplicateTemplate(library, glacier.id)!
    expect(copy.name).toBe('Glacier (copy)')
    expect(copy.bags.map((b) => b.id)).not.toContain('gl-pack')
    expect(copy.entries.map((e) => e.bagId)).toEqual([copy.bags[0]!.id, copy.bags[0]!.id])
    expect(() => parseLibrary(serializeLibrary(library))).not.toThrow()
  })

  it('deletes a template, leaving trips started from it', () => {
    const { library, ski, glacier } = setup()
    const trip = createTrip(library, { name: 'Baker', templateIds: [ski.id, glacier.id] })
    deleteTemplate(library, ski.id)
    expect(library.templates).toEqual([glacier])
    expect(trip.templateIds).toEqual([glacier.id])
    expect(trip.entries).toHaveLength(3)
  })

  it('updates a template’s details, ignoring an empty name', () => {
    const { library, ski } = setup()
    updateTemplate(library, ski.id, { name: '  ', description: ' Day tours ' })
    expect(ski).toMatchObject({ name: 'Ski day', description: 'Day tours' })
  })
})

describe('addItemByName', () => {
  it('adds the inventory’s item with that name, ignoring case', () => {
    const { library } = setup()
    const trip = createTrip(library, { name: 'Baker' })
    const result = addItemByName(library, trip, '  beacon ')
    expect(result).toMatchObject({ created: false, alreadyListed: false, item: { name: 'Beacon' } })
    expect(trip.entries).toEqual([{ itemId: idOf(library, 'Beacon'), quantity: 1, bagId: null, packed: false }])
  })

  it('creates a new item, in the given category and bag', () => {
    const { library, ski } = setup()
    const category = library.categories[0]!.id
    const result = addItemByName(library, ski, 'Voile straps', { categoryId: category, bagId: 'ski-pack' })
    expect(result).toMatchObject({ created: true, item: { name: 'Voile straps', categoryId: category, weightG: null } })
    expect(ski.entries.at(-1)).toEqual({ itemId: result.item.id, quantity: 1, bagId: 'ski-pack' })
  })

  it('leaves an item already on the list as it is', () => {
    const { library, glacier } = setup()
    const result = addItemByName(library, glacier, 'Ski socks', { bagId: null })
    expect(result.alreadyListed).toBe(true)
    expect(glacier.entries[0]).toMatchObject({ quantity: 2, bagId: 'gl-pack' })
  })

  it('makes a new item rather than reviving an archived one', () => {
    const { library } = setup()
    updateItem(library, idOf(library, 'Crampons'), { archived: true })
    const trip = createTrip(library, { name: 'Baker' })
    expect(addItemByName(library, trip, 'Crampons').created).toBe(true)
  })
})

describe('dropEntry', () => {
  it('moves an entry into another bag, next to the entry it was dropped beside', () => {
    const { library, glacier } = setup()
    const before = glacier.entries.map((entry) => entry.itemId)
    const last = before.at(-1)!
    dropEntry(library, glacier, last, { bagId: null }, { before: before[0]! })
    expect(glacier.entries.map((entry) => entry.itemId)).toEqual([last, ...before.slice(0, -1)])
    expect(glacier.entries[0]!.bagId).toBeNull()
  })

  it('recategorizes the item when dropped into another category', () => {
    const { library, ski } = setup()
    const clothes = addCategory(library, 'Clothes')
    const itemId = ski.entries[0]!.itemId
    dropEntry(library, ski, itemId, { categoryId: clothes.id }, null)
    expect(library.items.find((item) => item.id === itemId)!.categoryId).toBe(clothes.id)
    expect(ski.entries[0]!.itemId).toBe(itemId)
  })

  it('keeps a trip entry’s packed state', () => {
    const { library } = setup()
    const trip = createTrip(library, { name: 'Baker' })
    addEntry(trip, idOf(library, 'Beacon'))
    addEntry(trip, idOf(library, 'Crampons'))
    trip.entries[1]!.packed = true
    dropEntry(library, trip, idOf(library, 'Crampons'), { bagId: null }, { before: idOf(library, 'Beacon') })
    expect(trip.entries.map((entry) => entry.packed)).toEqual([true, false])
  })
})
