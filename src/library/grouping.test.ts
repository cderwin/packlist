import { describe, expect, it } from 'vitest'
import { groupByBag, groupByCategory, matchesSearch } from './grouping'
import { addCategory } from './items'
import { libraryWith } from './testing'

describe('groupByCategory', () => {
  it('follows category order, puts uncategorized last, sorts by name and drops empty groups', () => {
    const library = libraryWith({ name: 'Zipper pulls' }, { name: 'Axe' }, { name: 'Loose', categoryId: null })
    const clothes = addCategory(library, 'Clothes')
    addCategory(library, 'Empty')
    library.categories.reverse()
    library.items.push({ ...library.items[0]!, id: 'shell', name: 'Shell', categoryId: clothes.id })
    const groups = groupByCategory(library, library.items, (item) => item)
    expect(groups.map((g) => [g.category?.name ?? null, g.members.map((i) => i.name)])).toEqual([
      ['Clothes', ['Shell']],
      ['Gear', ['Axe', 'Zipper pulls']],
      [null, ['Loose']],
    ])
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
  it('follows bag order, keeps empty bags, puts loose items last, and sorts by category then name', () => {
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
    const groups = groupByBag(library, bags, entries, (entry) => items.get(entry.itemId))
    expect(groups.map((g) => [g.bag?.id ?? null, g.members.map((e) => items.get(e.itemId)!.name)])).toEqual([
      ['pack', ['Beacon', 'Shell']],
      ['empty', []],
      [null, ['Axe', 'Axe']],
    ])
  })

  it('leaves out an empty "not in a bag" group', () => {
    expect(groupByBag({ categories: [] }, [], [], () => undefined)).toEqual([])
  })
})
