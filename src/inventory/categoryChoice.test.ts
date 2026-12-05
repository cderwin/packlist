import { describe, expect, it } from 'vitest'
import { libraryWith } from '@/library/testing'
import { categoryChoiceError, NEW_CATEGORY, resolveCategoryChoice, UNCATEGORIZED } from './categoryChoice'

describe('category choices', () => {
  it('passes an existing category through, and uncategorized as null', () => {
    const library = libraryWith()
    const gear = library.categories[0]!.id
    expect(resolveCategoryChoice(library, gear, '')).toBe(gear)
    expect(resolveCategoryChoice(library, UNCATEGORIZED, 'ignored')).toBeNull()
    expect(library.categories).toHaveLength(1)
  })

  it('adds a new category, or reuses one already named that', () => {
    const library = libraryWith()
    const clothes = resolveCategoryChoice(library, NEW_CATEGORY, ' Clothes ')
    expect(library.categories.map((c) => c.name)).toEqual(['Gear', 'Clothes'])
    expect(resolveCategoryChoice(library, NEW_CATEGORY, 'clothes')).toBe(clothes)
    expect(resolveCategoryChoice(library, NEW_CATEGORY, 'GEAR')).toBe(library.categories[0]!.id)
    expect(library.categories).toHaveLength(2)
  })

  it('needs a name for a new category', () => {
    expect(categoryChoiceError(NEW_CATEGORY, '  ')).toBe('Name the new category')
    expect(categoryChoiceError(NEW_CATEGORY, 'Clothes')).toBeNull()
    expect(categoryChoiceError(UNCATEGORIZED, '')).toBeNull()
  })
})
