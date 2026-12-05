import { describe, expect, it } from 'vitest'
import { updateItem } from './items'
import { createTemplate, createTrip, mergeTemplates } from './lists'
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
