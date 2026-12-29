import { describe, expect, it } from 'vitest'
import { addCategory, renameCategory } from './categories'
import { createTrip, setEntryCategory } from './lists'
import { parseLibrary, serializeLibrary } from './storage'
import { idOf, libraryWith } from './testing'
import {
  chargeableEntries,
  copyTrip,
  deleteTrip,
  formatTripDates,
  localToday,
  packingProgress,
  setAllPacked,
  templateFromTrip,
  togglePacked,
  tripsByTiming,
  updateTrip,
} from './trips'
import type { Trip } from './schema'

function setup() {
  const library = libraryWith({ name: 'Beacon' }, { name: 'Shovel' }, { name: 'Spare skins' })
  const trip = createTrip(library, { name: 'Baker' })
  trip.bags.push({ kind: 'adhoc', id: 'pack', name: 'Pack' })
  trip.entries.push(
    { itemId: idOf(library, 'Beacon'), quantity: 1, categoryId: null, bagId: 'pack', packed: false },
    { itemId: idOf(library, 'Shovel'), quantity: 1, categoryId: null, bagId: null, packed: false },
    { itemId: idOf(library, 'Spare skins'), quantity: 0, categoryId: null, bagId: null, packed: false },
  )
  return { library, trip }
}

describe('packing', () => {
  it('toggles and counts what’s going', () => {
    const { library, trip } = setup()
    togglePacked(trip, idOf(library, 'Beacon'))
    togglePacked(trip, idOf(library, 'Spare skins'))
    expect(packingProgress(trip)).toEqual({ packed: 1, total: 2 })
    togglePacked(trip, idOf(library, 'Beacon'))
    expect(packingProgress(trip)).toEqual({ packed: 0, total: 2 })
  })

  it('packs or unpacks everything', () => {
    const { trip } = setup()
    setAllPacked(trip, true)
    expect(packingProgress(trip)).toEqual({ packed: 2, total: 2 })
    setAllPacked(trip, false)
    expect(trip.entries.some((e) => e.packed)).toBe(false)
  })
})

describe('trip details', () => {
  it('updates details, ignoring an empty name', () => {
    const { library, trip } = setup()
    updateTrip(library, trip.id, { name: ' ', startDate: '2027-01-09', endDate: '2027-01-12', notes: ' Hut ' })
    expect(trip).toMatchObject({ name: 'Baker', startDate: '2027-01-09', endDate: '2027-01-12', notes: 'Hut' })
  })

  it('deletes a trip', () => {
    const { library, trip } = setup()
    deleteTrip(library, trip.id)
    expect(library.trips).toEqual([])
  })

  it('makes a template from a trip, without packed marks, with its own bags', () => {
    const { library, trip } = setup()
    setAllPacked(trip, true)
    const template = templateFromTrip(library, trip.id, 'Baker kit')!
    expect(template.name).toBe('Baker kit')
    expect(template.entries[0]).toEqual({ itemId: idOf(library, 'Beacon'), quantity: 1, categoryId: null, bagId: template.bags[0]!.id })
    expect(template.bags[0]!.id).not.toBe('pack')
    expect(() => parseLibrary(serializeLibrary(library))).not.toThrow()
  })
})

describe('when trips are', () => {
  const trip = (name: string, startDate: string | null, endDate: string | null = null, createdAt = '2026-01-01T00:00:00Z') =>
    ({ name, startDate, endDate, createdAt }) as Trip

  it('splits upcoming (with today’s and undated) from past, in list order', () => {
    const trips = [
      trip('last year', '2025-12-01'),
      trip('undated old', null, null, '2026-01-01T00:00:00Z'),
      trip('later', '2027-02-01'),
      trip('ends today', '2026-12-01', '2026-12-04'),
      trip('undated new', null, null, '2026-11-01T00:00:00Z'),
      trip('last month', '2026-11-01', '2026-11-03'),
    ]
    const { upcoming, past } = tripsByTiming(trips, '2026-12-04')
    expect(upcoming.map((t) => t.name)).toEqual(['ends today', 'later', 'undated new', 'undated old'])
    expect(past.map((t) => t.name)).toEqual(['last month', 'last year'])
  })

  it('formats dates', () => {
    // ICU puts thin spaces around the dash.
    expect(formatTripDates({ startDate: '2027-01-09', endDate: '2027-01-12' })).toMatch(/^Jan 9\s–\s12, 2027$/)
    expect(formatTripDates({ startDate: '2027-01-09', endDate: null })).toBe('Jan 9, 2027')
    expect(formatTripDates({ startDate: '2027-01-09', endDate: '2027-01-09' })).toBe('Jan 9, 2027')
    expect(formatTripDates({ startDate: null, endDate: null })).toBeNull()
  })

  it('knows today’s local date', () => {
    expect(localToday(new Date(2026, 11, 4, 23, 30))).toBe('2026-12-04')
  })
})

describe('chargeableEntries', () => {
  it('lists the chargeable items going, in list order', () => {
    const library = libraryWith(
      { name: 'Phone', chargeable: true },
      { name: 'Shovel' },
      { name: 'Headlamp', chargeable: true },
      { name: 'Radio', chargeable: true },
    )
    const trip = createTrip(library, { name: 'Baker' })
    trip.entries.push(
      { itemId: idOf(library, 'Headlamp'), quantity: 2, categoryId: null, bagId: null, packed: true },
      { itemId: idOf(library, 'Shovel'), quantity: 1, categoryId: null, bagId: null, packed: false },
      { itemId: idOf(library, 'Phone'), quantity: 1, categoryId: null, bagId: null, packed: false },
      { itemId: idOf(library, 'Radio'), quantity: 0, categoryId: null, bagId: null, packed: false },
    )
    expect(chargeableEntries(library, trip).map(({ item, entry }) => [item.name, entry.quantity])).toEqual([
      ['Headlamp', 2],
      ['Phone', 1],
    ])
  })
})

describe('copyTrip', () => {
  it('copies the list into a new trip, nothing packed, sharing no bags', () => {
    const { library, trip } = setup()
    trip.templateIds = ['tp']
    setAllPacked(trip, true)
    const details = { name: ' Baker again ', startDate: '2027-01-02', endDate: null, notes: '' }
    trip.state = 'packing'
    const copy = copyTrip(library, trip.id, details, new Date('2026-12-06T00:00:00Z'))!
    expect(copy.state).toBe('editing')
    expect(library.trips).toHaveLength(2)
    expect(copy).toMatchObject({ name: 'Baker again', startDate: '2027-01-02', templateIds: ['tp'] })
    expect(copy.id).not.toBe(trip.id)
    expect(copy.entries.map((e) => [e.itemId, e.quantity, e.packed])).toEqual(
      trip.entries.map((e) => [e.itemId, e.quantity, false]),
    )
    expect(copy.bags).toEqual([{ kind: 'adhoc', id: expect.not.stringMatching(/^pack$/), name: 'Pack' }])
    expect(copy.entries[0]!.bagId).toBe(copy.bags[0]!.id)
    expect(trip.entries.every((e) => e.packed)).toBe(true)
    expect(() => parseLibrary(serializeLibrary(library))).not.toThrow()
  })

  it('does nothing for an unknown trip', () => {
    const { library } = setup()
    expect(copyTrip(library, 'nope', { name: 'X', startDate: null, endDate: null, notes: '' })).toBeUndefined()
  })

  it('copies the trip’s categories, to change on their own', () => {
    const { library, trip } = setup()
    const safety = addCategory(trip, 'Safety')
    setEntryCategory(trip, idOf(library, 'Beacon'), safety.id)
    const copy = copyTrip(library, trip.id, { name: 'Again', startDate: null, endDate: null, notes: '' })!
    const template = templateFromTrip(library, trip.id, 'Kit')!
    renameCategory(trip, safety.id, 'Avalanche')
    for (const list of [copy, template]) {
      expect(list.categories.map((c) => c.name)).toEqual(['Safety'])
      expect(list.entries[0]!.categoryId).toBe(list.categories[0]!.id)
      expect(list.categories[0]!.id).not.toBe(safety.id)
    }
  })
})
