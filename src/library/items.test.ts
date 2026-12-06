import { describe, expect, it } from 'vitest'
import { addCategory, dropCategory, dropItem, itemUsage, moveCategory, removeCategory, removeItem } from './items'
import { createTemplate } from './lists'
import { idOf, libraryWith } from './testing'

describe('removeItem', () => {
  it('deletes an item no list uses', () => {
    const library = libraryWith({ name: 'Headlamp' })
    expect(removeItem(library, idOf(library, 'Headlamp'))).toBe('deleted')
    expect(library.items).toEqual([])
  })

  it('archives an item a template uses', () => {
    const library = libraryWith({ name: 'Headlamp' })
    const id = idOf(library, 'Headlamp')
    createTemplate(library, { name: 'Overnight' }).entries.push({ itemId: id, quantity: 1, bagId: null })
    expect(removeItem(library, id)).toBe('archived')
    expect(library.items[0]?.archived).toBe(true)
  })

  it('archives a bag a list carries things in', () => {
    const library = libraryWith({ name: 'Hyperlite 55', isBag: true })
    const id = idOf(library, 'Hyperlite 55')
    createTemplate(library, { name: 'Glacier' }).bags.push({ kind: 'catalog', id: 'b1', itemId: id })
    expect(itemUsage(library, id).templates).toHaveLength(1)
    expect(removeItem(library, id)).toBe('archived')
  })
})

describe('removeCategory', () => {
  it('leaves its items uncategorized', () => {
    const library = libraryWith()
    const gloves = addCategory(library, 'Gloves')
    library.items.push({
      id: 'i1', name: 'Skimo gloves', categoryId: gloves.id, weightG: 90, notes: '',
      isBag: false, worn: false, consumable: false, chargeable: false, archived: false,
    })
    removeCategory(library, gloves.id)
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

describe('dropItem', () => {
  it('moves an item into a category, next to the item it was dropped beside', () => {
    const library = libraryWith({ name: 'Beacon' }, { name: 'Probe' }, { name: 'Shell', categoryId: null })
    const clothes = addCategory(library, 'Clothes')
    dropItem(library, idOf(library, 'Shell'), clothes.id, null)
    dropItem(library, idOf(library, 'Probe'), clothes.id, { after: idOf(library, 'Shell') })
    expect(library.items.map((item) => [item.name, item.categoryId === clothes.id])).toEqual([
      ['Beacon', false],
      ['Shell', true],
      ['Probe', true],
    ])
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
