import { describe, expect, it } from 'vitest'
import { addCategory, dropCategory, moveCategory, removeCategory } from './categories'
import { libraryWith } from './testing'

describe('removeCategory', () => {
  it('leaves its items uncategorized', () => {
    const library = libraryWith()
    const gloves = addCategory(library, 'Gloves')
    library.items.push({
      id: 'i1', name: 'Skimo gloves', categoryId: gloves.id, weightG: 90, notes: '',
      isBag: false, worn: false, consumable: false, chargeable: false, archived: false,
    })
    removeCategory(library, library.items, gloves.id)
    expect(library.categories.map((c) => c.name)).toEqual(['Gear'])
    expect(library.items[0]?.categoryId).toBeNull()
  })
})

describe('moveCategory', () => {
  it('moves a category, and stops at the ends', () => {
    const library = libraryWith()
    const [gear, clothes] = [library.categories[0]!, addCategory(library, 'Clothes')]
    moveCategory(library, clothes.id, -1)
    expect(library.categories.map((c) => c.name)).toEqual(['Clothes', 'Gear'])
    moveCategory(library, clothes.id, -1)
    moveCategory(library, gear.id, 1)
    expect(library.categories.map((c) => c.name)).toEqual(['Clothes', 'Gear'])
  })
})

describe('dropCategory', () => {
  it('moves a category next to the one it was dropped beside', () => {
    const library = libraryWith()
    for (const name of ['Clothes', 'Food', 'Tech']) addCategory(library, name)
    const id = (name: string) => library.categories.find((category) => category.name === name)!.id
    // A list showing only Gear and Tech: dropping Tech above Gear puts it right before Gear.
    dropCategory(library, id('Tech'), { before: id('Gear') })
    expect(library.categories.map((category) => category.name)).toEqual(['Tech', 'Gear', 'Clothes', 'Food'])
    dropCategory(library, id('Tech'), { after: id('Food') })
    expect(library.categories.map((category) => category.name)).toEqual(['Gear', 'Clothes', 'Food', 'Tech'])
  })
})
