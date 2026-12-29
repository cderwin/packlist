import { describe, expect, it } from 'vitest'
import { addCategory } from './categories'
import { groupByBag, groupByCategory, matchesSearch } from './grouping'
import { libraryWith } from './testing'

describe('groupByCategory', () => {
  it('follows category order, puts uncategorized last, keeps members in order and drops empty groups', () => {
    const library = libraryWith({ name: 'Zipper pulls' }, { name: 'Axe' }, { name: 'Loose', categoryId: null })
    const clothes = addCategory(library, 'Clothes')
    addCategory(library, 'Empty')
    library.categories.reverse()
    library.items.push({ ...library.items[0]!, id: 'shell', name: 'Shell', categoryId: clothes.id })
    const groups = groupByCategory(library.categories, library.items)
    expect(groups.map((g) => [g.category?.name ?? null, g.members.map((i) => i.name)])).toEqual([
      ['Clothes', ['Shell']],
      ['Gear', ['Zipper pulls', 'Axe']],
      [null, ['Loose']],
    ])
  })

  it('can keep empty categories, but not an empty uncategorized group', () => {
    const categories = [{ id: 'c1', name: 'Food' }]
    expect(groupByCategory(categories, [], { keepEmpty: true })).toEqual([{ category: categories[0], members: [] }])
  })
})

describe('matchesSearch', () => {
  const [item] = libraryWith({ name: 'Ski crampons', notes: '105 mm' }).items
  it.each([
    ['ski', true],
    ['crampons ski', true],
    ['105', true],
    ['gear', true],
    ['ice axe', false],
  ])('%j → %s', (query, expected) => {
    expect(matchesSearch(item!, { id: 'c', name: 'Gear' }, query)).toBe(expected)
  })
})

describe('groupByBag', () => {
  it('follows bag order, keeps empty bags, puts loose items last, and keeps entries in order', () => {
    const library = libraryWith({ name: 'Beacon' }, { name: 'Axe' })
    const clothes = addCategory(library, 'Clothes')
    library.items.push({ ...library.items[0]!, id: 'shell', name: 'Shell', categoryId: clothes.id })
    const [beacon, axe] = library.items
    const bags = [
      { kind: 'adhoc' as const, id: 'pack', name: 'Pack' },
      { kind: 'adhoc' as const, id: 'empty', name: 'Empty' },
    ]
    const entries = [
      { itemId: 'shell', bagId: 'pack' },
      { itemId: beacon!.id, bagId: 'pack' },
      { itemId: axe!.id, bagId: null },
      { itemId: axe!.id, bagId: 'gone' },
    ]
    const items = new Map(library.items.map((item) => [item.id, item]))
    const groups = groupByBag(bags, entries)
    expect(groups.map((g) => [g.bag?.id ?? null, g.members.map((e) => items.get(e.itemId)!.name)])).toEqual([
      ['pack', ['Shell', 'Beacon']],
      ['empty', []],
      [null, ['Axe', 'Axe']],
    ])
  })

  it('leaves out an empty "not in a bag" group', () => {
    expect(groupByBag([], [])).toEqual([])
  })
})
