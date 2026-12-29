import { describe, expect, it } from 'vitest'
import { addCategory } from './categories'
import { dropItem, itemUsage, removeItem } from './items'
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
    createTemplate(library, { name: 'Overnight' }).entries.push({ itemId: id, quantity: 1, categoryId: null, bagId: null })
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
