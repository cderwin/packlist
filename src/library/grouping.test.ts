import { describe, expect, it } from 'vitest'
import { groupByCategory, matchesSearch } from './grouping'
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
