import { describe, expect, it } from 'vitest'
import { formatWeight, listTotals, parseWeight, weightInputValue } from './weights'
import { idOf, libraryWith } from './testing'

describe('formatWeight', () => {
  it.each([
    [1240, 'g', '1,240 g'],
    [1240, 'kg', '1.24 kg'],
    [1240, 'oz', '43.7 oz'],
    [1240, 'lb', '2.73 lb'],
    [0, 'lb', '0.00 lb'],
  ] as const)('%d g in %s is %s', (grams, unit, text) => {
    expect(formatWeight(grams, unit)).toBe(text)
  })
})

describe('weightInputValue', () => {
  it('shows a plain number, one decimal finer than the display', () => {
    expect(weightInputValue(1240, 'g')).toBe('1240')
    expect(weightInputValue(1240, 'lb')).toBe('2.734')
    expect(weightInputValue(null, 'oz')).toBe('')
  })

  it('round-trips through parseWeight closely enough', () => {
    expect(parseWeight(weightInputValue(1240, 'oz'), 'oz')).toBeCloseTo(1240, 0)
  })
})

describe('parseWeight', () => {
  it('reads a number in the unit', () => {
    expect(parseWeight('1,240', 'g')).toBe(1240)
    expect(parseWeight(' 2 ', 'lb')).toBeCloseTo(907.18, 2)
  })

  it.each(['', 'abc', '-1'])('rejects %j', (text) => {
    expect(parseWeight(text, 'g')).toBeNull()
  })
})

describe('listTotals', () => {
  const library = libraryWith(
    { name: 'Pack', isBag: true, weightG: 900 },
    { name: 'Boots', weightG: 1500, worn: true },
    { name: 'Bars', weightG: 60, consumable: true },
    { name: 'Socks', weightG: 80, categoryId: null },
    { name: 'Radio', weightG: null },
  )
  const list = {
    categories: [{ id: 'food', name: 'Food' }],
    bags: [{ kind: 'catalog' as const, id: 'pack', itemId: idOf(library, 'Pack') }],
    entries: [
      { itemId: idOf(library, 'Boots'), quantity: 1, categoryId: null, bagId: null },
      { itemId: idOf(library, 'Bars'), quantity: 4, categoryId: 'food', bagId: 'pack' },
      { itemId: idOf(library, 'Socks'), quantity: 2, categoryId: null, bagId: 'pack' },
      { itemId: idOf(library, 'Radio'), quantity: 1, categoryId: null, bagId: 'pack' },
    ],
  }

  it('splits base, worn and consumable, counting the pack itself', () => {
    expect(listTotals(library, list)).toMatchObject({
      totalG: 900 + 1500 + 240 + 160,
      baseG: 900 + 160,
      wornG: 1500,
      consumableG: 240,
      unknownCount: 1,
      bagsG: 900,
    })
  })

  it('sums by bag (with the bag itself) and by the list’s category (without)', () => {
    const totals = listTotals(library, list)
    expect(totals.byBag).toEqual(new Map([[null, 1500], ['pack', 240 + 160 + 900]]))
    expect(totals.byCategory).toEqual(new Map([[null, 1500 + 160], ['food', 240]]))
  })

  it('skips entries with a quantity of zero', () => {
    const totals = listTotals(library, { categories: [], bags: [], entries: [{ itemId: idOf(library, 'Radio'), quantity: 0, categoryId: null, bagId: null }] })
    expect(totals.unknownCount).toBe(0)
  })
})
