import { describe, expect, it } from 'vitest'
import { moveTo, placementAt } from './order'

const ids = (things: { id: string }[]) => things.map((thing) => thing.id).join('')
const things = (letters: string) => [...letters].map((id) => ({ id }))
const idOf = (thing: { id: string }) => thing.id

describe('placementAt', () => {
  it('puts it before whatever now follows it', () => {
    expect(placementAt(['a', 'b', 'c'], 'c', 0)).toEqual({ before: 'a' })
    expect(placementAt(['a', 'b', 'c'], 'a', 1)).toEqual({ before: 'c' })
  })

  it('puts it after the last one when dropped at the end', () => {
    expect(placementAt(['a', 'b'], 'a', 1)).toEqual({ after: 'b' })
    expect(placementAt(['a', 'b'], 'x', 2)).toEqual({ after: 'b' })
  })

  it('has no placement in an empty group', () => {
    expect(placementAt([], 'x', 0)).toBeNull()
    expect(placementAt(['x'], 'x', 0)).toBeNull()
  })
})

describe('moveTo', () => {
  it('moves before or after a neighbor', () => {
    const list = things('abcde')
    moveTo(list, idOf, 'e', { before: 'b' })
    expect(ids(list)).toBe('aebcd')
    moveTo(list, idOf, 'a', { after: 'c' })
    expect(ids(list)).toBe('ebcad')
  })

  it('places relative to the neighbor even when others sit between them', () => {
    // The view showed only a, c and e; dropping e between a and c puts it right before c.
    const list = things('abcde')
    moveTo(list, idOf, 'e', { before: 'c' })
    expect(ids(list)).toBe('abecd')
  })

  it('leaves the order alone without a placement or with an unknown id', () => {
    const list = things('abc')
    moveTo(list, idOf, 'a', null)
    moveTo(list, idOf, 'x', { before: 'a' })
    moveTo(list, idOf, 'a', { before: 'x' })
    moveTo(list, idOf, 'a', { after: 'a' })
    expect(ids(list)).toBe('abc')
  })
})
