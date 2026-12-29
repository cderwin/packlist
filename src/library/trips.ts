import { newId } from './ids'
import { copyList, createTemplate } from './lists'
import type { Item, Library, Template, Trip, TripEntry, TripState } from './schema'

/** Trips: packing them, their details, and when they are. */

export function togglePacked(trip: Trip, itemId: string): void {
  const entry = trip.entries.find((e) => e.itemId === itemId)
  if (entry) entry.packed = !entry.packed
}

/** Mark everything packed or (to start over) unpacked. */
export function setAllPacked(trip: Trip, packed: boolean): void {
  for (const entry of trip.entries) entry.packed = packed
}

/** How much of a trip is packed. Entries with a quantity of zero aren't going, so they don't count. */
export function packingProgress(trip: Trip): { packed: number; total: number } {
  const going = trip.entries.filter((entry) => entry.quantity > 0)
  return { packed: going.filter((entry) => entry.packed).length, total: going.length }
}

/** What on a trip needs charging before it: the chargeable items going (quantity above zero), in list order. */
export function chargeableEntries(library: Pick<Library, 'items'>, trip: Trip): { entry: TripEntry; item: Item }[] {
  const items = new Map(library.items.map((item) => [item.id, item]))
  return trip.entries.flatMap((entry) => {
    const item = items.get(entry.itemId)
    return item?.chargeable && entry.quantity > 0 ? [{ entry, item }] : []
  })
}

export interface TripDetails {
  name: string
  startDate: string | null
  endDate: string | null
  notes: string
}

export function updateTrip(library: Library, id: string, changes: Partial<TripDetails>): void {
  const trip = library.trips.find((t) => t.id === id)
  if (!trip) return
  if (changes.name !== undefined && changes.name.trim() !== '') trip.name = changes.name.trim()
  if (changes.startDate !== undefined) trip.startDate = changes.startDate
  if (changes.endDate !== undefined) trip.endDate = changes.endDate
  if (changes.notes !== undefined) trip.notes = changes.notes.trim()
}

/** Switch a trip between editing its list and packing it. */
export function setTripState(trip: Trip, state: TripState): void {
  trip.state = state
}

export function deleteTrip(library: Library, id: string): void {
  library.trips = library.trips.filter((t) => t.id !== id)
}

/**
 * A new trip with another trip's list (say, the same trip next year): its items, quantities, categories and bags, and the
 * templates it was started from, with nothing packed. Name, dates and notes are the new trip's own.
 */
export function copyTrip(library: Library, tripId: string, details: TripDetails, now: Date = new Date()): Trip | undefined {
  const source = library.trips.find((t) => t.id === tripId)
  if (!source) return undefined
  const { categories, bags, entries } = copyList(source)
  const trip: Trip = {
    id: newId(),
    name: details.name.trim(),
    startDate: details.startDate,
    endDate: details.endDate,
    notes: details.notes.trim(),
    state: 'editing',
    templateIds: [...source.templateIds],
    categories,
    bags,
    entries: entries.map((entry) => ({ ...entry, packed: false })),
    createdAt: now.toISOString(),
  }
  library.trips.push(trip)
  return trip
}

/** A new template from a trip's list (say, after a trip that went well), without its packed marks. */
export function templateFromTrip(library: Library, tripId: string, name: string): Template | undefined {
  const trip = library.trips.find((t) => t.id === tripId)
  if (!trip) return undefined
  const template = createTemplate(library, { name })
  Object.assign(template, copyList(trip))
  return template
}

/** Today as an ISO date (YYYY-MM-DD) in local time, which is how trip dates are kept. */
export function localToday(now: Date = new Date()): string {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}

/**
 * Trips split into upcoming (including today's, and undated ones, which are usually being planned) and past, ordered
 * for the trip list: upcoming soonest first with undated ones after; past most recent first.
 */
export function tripsByTiming(trips: readonly Trip[], today: string): { upcoming: Trip[]; past: Trip[] } {
  const lastDay = (trip: Trip) => trip.endDate ?? trip.startDate
  const upcoming = trips.filter((trip) => (lastDay(trip) ?? today) >= today)
  const past = trips.filter((trip) => !upcoming.includes(trip))
  const byStart = (a: Trip, b: Trip) => (a.startDate ?? '9999').localeCompare(b.startDate ?? '9999')
  return {
    upcoming: upcoming.sort((a, b) => byStart(a, b) || b.createdAt.localeCompare(a.createdAt)),
    past: past.sort((a, b) => (lastDay(b) ?? '').localeCompare(lastDay(a) ?? '')),
  }
}

/** A trip's dates for display, e.g. "Jan 9 – 12, 2027", or null when it has none. */
export function formatTripDates(trip: Pick<Trip, 'startDate' | 'endDate'>, locale = 'en-US'): string | null {
  const parse = (iso: string) => {
    const [year, month, day] = iso.split('-').map(Number)
    return new Date(year!, month! - 1, day!)
  }
  const format = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', year: 'numeric' })
  const { startDate, endDate } = trip
  if (startDate && endDate && endDate !== startDate) return format.formatRange(parse(startDate), parse(endDate))
  const only = startDate ?? endDate
  return only ? format.format(parse(only)) : null
}
