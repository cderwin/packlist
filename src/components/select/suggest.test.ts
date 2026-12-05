import { describe, expect, it } from 'vitest'
import { recentPicks, rememberPick } from './recent'
import { highlight, matchLabel, suggest, type SelectOption } from './suggest'
import { memoryStorage } from '@/library/testing'

const options = (...labels: string[]): SelectOption[] => labels.map((label) => ({ value: label, label }))
const labels = (sections: ReturnType<typeof suggest>) => sections.flatMap((s) => s.rows.map((r) => r.option.label))

describe('matchLabel', () => {
  it.each([
    ['Beacon', 'beacon', 0, [[0, 6]]],
    ['Beacon', 'bea', 1, [[0, 3]]],
    ['Ski crampons', 'cr', 2, [[4, 6]]],
    ['Ski crampons', 'amp', 3, [[6, 9]]],
    ['Beacon', 'bcn', 4, [[0, 1], [3, 4], [5, 6]]],
  ])('%s ~ %s: tier %i', (label, query, tier, ranges) => {
    expect(matchLabel(label, query)).toEqual({ tier, ranges })
  })

  it('doesn’t match letters out of order', () => {
    expect(matchLabel('Beacon', 'ncb')).toBeNull()
  })
})

describe('suggest', () => {
  const gear = options('Crampons', 'Ski crampons', 'Ice axe', 'Carabiner', 'Beacon')

  it('puts better matches first, then heavier weights, then the given order', () => {
    expect(labels(suggest(gear, 'cr'))).toEqual(['Crampons', 'Ski crampons', 'Carabiner'])
    const weighted = gear.map((option) => ({ ...option, weight: option.label === 'Carabiner' ? 5 : 0 }))
    expect(labels(suggest(weighted, 'c'))).toEqual(['Carabiner', 'Crampons', 'Ski crampons', 'Ice axe', 'Beacon'])
  })

  it('matches as loosely as configured', () => {
    expect(labels(suggest(gear, 'cmp', { match: 'fuzzy' }))).toEqual(['Crampons', 'Ski crampons'])
    expect(labels(suggest(gear, 'cmp', { match: 'substring' }))).toEqual([])
    expect(labels(suggest(gear, 'amp', { match: 'substring' }))).toEqual(['Crampons', 'Ski crampons'])
    expect(labels(suggest(gear, 'amp', { match: 'prefix' }))).toEqual([])
    expect(labels(suggest(gear, 'ax', { match: 'prefix' }))).toEqual(['Ice axe'])
  })

  it('matches keywords after labels, and limits matches', () => {
    const withCategory = gear.map((option) => ({ ...option, keywords: 'Glacier' }))
    expect(labels(suggest(withCategory, 'glac', { match: 'substring' }))).toHaveLength(5)
    expect(labels(suggest(withCategory, 'c', { limit: 2 }))).toEqual(['Crampons', 'Carabiner'])
  })

  it('shows every option under its group when nothing’s typed', () => {
    const grouped: SelectOption[] = [
      { value: 'a', label: 'Shell', group: 'Clothes' },
      { value: 'b', label: 'Beacon', group: 'Gear' },
      { value: 'c', label: 'Puffy', group: 'Clothes' },
    ]
    expect(suggest(grouped, ' ').map((s) => [s.label, s.rows.map((r) => r.option.label)])).toEqual([
      ['Clothes', ['Shell', 'Puffy']],
      ['Gear', ['Beacon']],
    ])
  })

  it('offers recent picks first, once there are enough options', () => {
    const many = options('a', 'b', 'c', 'd', 'e', 'f', 'g', 'h')
    const sections = suggest(many, '', {}, ['g', 'gone', 'b', 'c', 'd'])
    expect(sections[0]).toMatchObject({ label: 'Recent' })
    expect(labels(sections.slice(0, 1))).toEqual(['g', 'b', 'c'])
    expect(labels(sections.slice(1))).toHaveLength(8)
    expect(suggest(options('a', 'b'), '', {}, ['b'])[0]!.label).toBeNull()
  })
})

describe('highlight', () => {
  it('cuts a label into matched and unmatched pieces', () => {
    expect(highlight('Beacon', [[0, 1], [5, 6]])).toEqual([
      { text: 'B', matched: true },
      { text: 'eaco', matched: false },
      { text: 'n', matched: true },
    ])
  })
})

describe('recent picks', () => {
  it('remembers the latest first, once each', () => {
    const storage = memoryStorage()
    rememberPick('bag', 'a', storage)
    rememberPick('bag', 'b', storage)
    rememberPick('bag', 'a', storage)
    expect(recentPicks('bag', storage)).toEqual(['a', 'b'])
    expect(recentPicks('other', storage)).toEqual([])
  })

  it('ignores what it can’t read', () => {
    expect(recentPicks('bag', memoryStorage({ 'packlistRecent:bag': '{nope' }))).toEqual([])
  })
})
