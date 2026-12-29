import type { Item, Library, PackingList } from './schema'

/** Weights: display units, and a list's totals. Weights are stored in grams. */

export type WeightUnit = 'g' | 'kg' | 'oz' | 'lb'

export const WEIGHT_UNITS: readonly WeightUnit[] = ['g', 'kg', 'oz', 'lb']

const GRAMS_PER: Record<WeightUnit, number> = { g: 1, kg: 1000, oz: 28.349523125, lb: 453.59237 }
/** Decimal places shown per unit: grams are already fine-grained, pounds need two to be useful. */
const DECIMALS: Record<WeightUnit, number> = { g: 0, kg: 2, oz: 1, lb: 2 }

/** A weight for display, e.g. "1,240 g", "2.73 lb". */
export function formatWeight(grams: number, unit: WeightUnit): string {
  const decimals = DECIMALS[unit]
  const value = (grams / GRAMS_PER[unit]).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
  return `${value} ${unit}`
}

/** A weight as an input's value in the given unit: a plain number, without needless decimals ("1240", "2.73"). */
export function weightInputValue(grams: number | null, unit: WeightUnit): string {
  if (grams === null) return ''
  return String(Number((grams / GRAMS_PER[unit]).toFixed(DECIMALS[unit] + 1)))
}

/** Parse a weight typed in the given unit back into grams; null when it isn't a non-negative number. */
export function parseWeight(text: string, unit: WeightUnit): number | null {
  const value = Number(text.replace(/,/g, '').trim())
  if (text.trim() === '' || !Number.isFinite(value) || value < 0) return null
  return value * GRAMS_PER[unit]
}

export interface ListTotals {
  /** Everything: entries and catalog bags. */
  totalG: number
  /** Total less worn and consumable items. */
  baseG: number
  wornG: number
  consumableG: number
  /** Entries whose item has no weight yet (not counted in any total). */
  unknownCount: number
  /** The list's catalog bags themselves. */
  bagsG: number
  /** By the list's category id (null: uncategorized), for entries; the bags themselves are `bagsG`. */
  byCategory: Map<string | null, number>
  /** By the list's bag id (null: not in a bag); a catalog bag's own weight counts toward it. */
  byBag: Map<string | null, number>
}

function add<K>(map: Map<K, number>, key: K, grams: number) {
  map.set(key, (map.get(key) ?? 0) + grams)
}

/** A template's or trip's weights. */
export function listTotals(library: Pick<Library, 'items'>, list: PackingList): ListTotals {
  const items = new Map<string, Item>(library.items.map((item) => [item.id, item]))
  const totals: ListTotals = {
    totalG: 0,
    baseG: 0,
    wornG: 0,
    consumableG: 0,
    unknownCount: 0,
    bagsG: 0,
    byCategory: new Map(),
    byBag: new Map(),
  }
  const count = (item: Item, grams: number, bagId: string | null) => {
    totals.totalG += grams
    if (item.worn) totals.wornG += grams
    else if (item.consumable) totals.consumableG += grams
    else totals.baseG += grams
    add(totals.byBag, bagId, grams)
  }
  for (const entry of list.entries) {
    const item = items.get(entry.itemId)
    if (!item || entry.quantity === 0) continue
    if (item.weightG === null) {
      totals.unknownCount += 1
      continue
    }
    count(item, item.weightG * entry.quantity, entry.bagId)
    add(totals.byCategory, entry.categoryId, item.weightG * entry.quantity)
  }
  for (const bag of list.bags) {
    const item = bag.kind === 'catalog' ? items.get(bag.itemId) : undefined
    if (item?.weightG == null) continue
    count(item, item.weightG, bag.id)
    totals.bagsG += item.weightG
  }
  return totals
}
