import { describe, expect, it } from 'vitest'
import { addCategory, dropCategory, removeCategory, renameCategory } from './categories'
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
  setEntryCategory,
  setQuantity,
  swapItem,
  updateTemplate,
  type AnyList,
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
    { itemId: idOf(library, 'Beacon'), quantity: 1, categoryId: null, bagId: 'ski-boot' },
    { itemId: idOf(library, 'Ski socks'), quantity: 1, categoryId: null, bagId: null },
  )
  const glacier = createTemplate(library, { name: 'Glacier' })
  glacier.bags.push({ kind: 'catalog', id: 'gl-pack', itemId: pack }, { kind: 'adhoc', id: 'gl-boot', name: 'boot bag ' })
  glacier.entries.push(
    { itemId: idOf(library, 'Ski socks'), quantity: 2, categoryId: null, bagId: 'gl-pack' },
    { itemId: idOf(library, 'Crampons'), quantity: 1, categoryId: null, bagId: 'gl-pack' },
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
    expect(socks).toEqual({ itemId: idOf(library, 'Ski socks'), quantity: 2, categoryId: null, bagId: pack?.id })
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
      state: 'editing',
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
    expect(trip.entries).toEqual([{ itemId: crampons, quantity: 2, categoryId: null, bagId: null, packed: false }])
    expect(ski.entries.at(-1)).toEqual({ itemId: crampons, quantity: 1, categoryId: null, bagId: null })
  })

  it('swaps an item, keeping its quantity and bag', () => {
    const { library, glacier } = setup()
    const [socks, beacon] = [idOf(library, 'Ski socks'), idOf(library, 'Beacon')]
    swapItem(glacier, socks, beacon)
    expect(glacier.entries[0]).toEqual({ itemId: beacon, quantity: 2, categoryId: null, bagId: 'gl-pack' })
  })

  it('merges a swap into an entry already on the list', () => {
    const { library, glacier } = setup()
    const [socks, crampons] = [idOf(library, 'Ski socks'), idOf(library, 'Crampons')]
    swapItem(glacier, crampons, socks)
    expect(glacier.entries).toEqual([{ itemId: socks, quantity: 2, categoryId: null, bagId: 'gl-pack' }])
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
    expect(trip.entries).toEqual([{ itemId: idOf(library, 'Beacon'), quantity: 1, categoryId: null, bagId: null, packed: false }])
  })

  it('creates a new item in the list’s category and bag, uncategorized in the inventory', () => {
    const { library, ski } = setup()
    const category = addCategory(ski, 'Repair').id
    const result = addItemByName(library, ski, 'Voile straps', { categoryId: category, bagId: 'ski-pack' })
    expect(result).toMatchObject({ created: true, item: { name: 'Voile straps', categoryId: null, weightG: null } })
    expect(ski.entries.at(-1)).toEqual({ itemId: result.item.id, quantity: 1, categoryId: category, bagId: 'ski-pack' })
  })

  it('leaves an item already on the list as it is', () => {
    const { library, glacier } = setup()
    const result = addItemByName(library, glacier, 'Ski socks', { bagId: null })
    expect(result.alreadyListed).toBe(true)
    expect(glacier.entries[0]).toMatchObject({ quantity: 2, categoryId: null, bagId: 'gl-pack' })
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
    const { glacier } = setup()
    const before = glacier.entries.map((entry) => entry.itemId)
    const last = before.at(-1)!
    dropEntry(glacier, last, { bagId: null }, { before: before[0]! })
    expect(glacier.entries.map((entry) => entry.itemId)).toEqual([last, ...before.slice(0, -1)])
    expect(glacier.entries[0]!.bagId).toBeNull()
  })

  it('moves an entry into another of the list’s categories', () => {
    const { library, ski } = setup()
    const clothes = addCategory(ski, 'Clothes')
    const itemId = ski.entries[0]!.itemId
    dropEntry(ski, itemId, { categoryId: clothes.id }, null)
    expect(ski.entries[0]).toMatchObject({ itemId, categoryId: clothes.id })
    expect(library.items.find((item) => item.id === itemId)!.categoryId).toBe(library.categories[0]!.id)
  })

  it('keeps a trip entry’s packed state', () => {
    const { library } = setup()
    const trip = createTrip(library, { name: 'Baker' })
    addEntry(trip, idOf(library, 'Beacon'))
    addEntry(trip, idOf(library, 'Crampons'))
    trip.entries[1]!.packed = true
    dropEntry(trip, idOf(library, 'Crampons'), { bagId: null }, { before: idOf(library, 'Beacon') })
    expect(trip.entries.map((entry) => entry.packed)).toEqual([true, false])
  })
})

describe('a list’s categories', () => {
  /** Ski day with socks in Clothes; Glacier with socks in Feet and crampons in "clothes ". */
  function categorized() {
    const { library, ski, glacier } = setup()
    const [socks, crampons, beacon] = ['Ski socks', 'Crampons', 'Beacon'].map((name) => idOf(library, name)) as [string, string, string]
    const clothes = addCategory(ski, 'Clothes')
    setEntryCategory(ski, socks, clothes.id)
    const feet = addCategory(glacier, 'Feet')
    glacier.categories.push({ id: 'gl-clothes', name: 'clothes ' })
    setEntryCategory(glacier, socks, feet.id)
    setEntryCategory(glacier, crampons, 'gl-clothes')
    return { library, ski, glacier, socks, crampons, beacon, clothes, feet }
  }
  const categoryNameOf = (list: AnyList, itemId: string) => {
    const id = list.entries.find((entry) => entry.itemId === itemId)?.categoryId
    return list.categories.find((category) => category.id === id)?.name
  }

  it('are independent of the inventory’s and other lists’', () => {
    const { library, ski, glacier, clothes } = categorized()
    const before = JSON.stringify([library.categories, library.items, glacier])
    renameCategory(ski, clothes.id, 'Layers')
    dropCategory(ski, addCategory(ski, 'Food').id, { before: clothes.id })
    removeCategory(ski, ski.entries, clothes.id)
    expect(JSON.stringify([library.categories, library.items, glacier])).toBe(before)

    const list = JSON.stringify(glacier)
    removeCategory(library, library.items, library.categories[0]!.id)
    expect(JSON.stringify(glacier)).toBe(list)
  })

  it('merge by name when templates combine, the first to categorize an item winning', () => {
    const { library, ski, glacier, socks, crampons, beacon } = categorized()
    setEntryCategory(ski, beacon, null)
    addEntry(glacier, beacon, { categoryId: 'gl-clothes' })
    const trip = createTrip(library, { name: 'Baker', templateIds: [ski.id, glacier.id] })
    expect(trip.categories.map((c) => c.name)).toEqual(['Clothes', 'Feet'])
    expect([socks, crampons, beacon].map((id) => categoryNameOf(trip, id))).toEqual(['Clothes', 'Clothes', 'Clothes'])
    const templateIds = [...ski.categories, ...glacier.categories].map((c) => c.id)
    expect(trip.categories.some((c) => templateIds.includes(c.id))).toBe(false)
    expect(() => parseLibrary(serializeLibrary(library))).not.toThrow()
  })

  it('come along with a copy, with their own ids', () => {
    const { library, glacier, socks } = categorized()
    const copy = duplicateTemplate(library, glacier.id)!
    expect(categoryNameOf(copy, socks)).toBe('Feet')
    renameCategory(copy, copy.categories[0]!.id, 'Boots')
    expect(categoryNameOf(glacier, socks)).toBe('Feet')
    expect(() => parseLibrary(serializeLibrary(library))).not.toThrow()
  })

  it('stay with the entry when its item is swapped', () => {
    const { glacier, socks, beacon } = categorized()
    swapItem(glacier, socks, beacon)
    expect(categoryNameOf(glacier, beacon)).toBe('Feet')
  })

  it('are the only ones its entries can be in', () => {
    const { library, ski, socks, crampons, feet } = categorized()
    setEntryCategory(ski, socks, feet.id)
    expect(categoryNameOf(ski, socks)).toBe('Clothes')
    // A category or bag chosen for new entries, then removed.
    addEntry(ski, crampons, { categoryId: 'gone', bagId: 'gone' })
    expect(ski.entries.at(-1)).toMatchObject({ categoryId: null, bagId: null })
    expect(() => parseLibrary(serializeLibrary(library))).not.toThrow()
  })
})
