import { describe, expect, it } from 'vitest'
import { addItem } from './items'
import { applyImport, guessRoles, importSummary, parseOutline, planImport, type OutlineNode } from './markdown'
import { parseLibrary, serializeLibrary } from './storage'
import { idOf, libraryWith } from './testing'
import type { Trip } from './schema'

// Shaped like a real list: a heading, bags as top-level bullets, categories inside them, tabs, `*` for packed, mixed
// bullet markers, and an empty trailing section.
const GLACIER = `Ski gear:
* skis
\t* Zero G skis*
\t* skins
\t* poles*
- bag
\t- 40L pack*
\t- essentials*
\t\t- inreach*
\t\t- headlamp (+ backup?)*
\t\t- first aid kit*
\t- gloves*
\t\t- skimo
\t\t- liners
\t- tech*
\t\t- crampons*
\t\t- ice axe*
- boot bag
\t- ski boots*
\t- beacon*

to pack:
*
`

const shape = (nodes: OutlineNode[]): unknown[] =>
  nodes.map((node) => (node.children.length ? [node.name, shape(node.children)] : node.name))

describe('parseOutline', () => {
  it('nests bullets under headings and by indent, and drops empty sections', () => {
    expect(shape(parseOutline(GLACIER))).toEqual([
      [
        'Ski gear',
        [
          ['skis', ['Zero G skis', 'skins', 'poles']],
          [
            'bag',
            [
              '40L pack',
              ['essentials', ['inreach', 'headlamp (+ backup?)', 'first aid kit']],
              ['gloves', ['skimo', 'liners']],
              ['tech', ['crampons', 'ice axe']],
            ],
          ],
          ['boot bag', ['ski boots', 'beacon']],
        ],
      ],
    ])
  })

  it('reads packed marks and quantities', () => {
    const nodes = parseOutline('- [x] stove\n- [ ] fuel x2\n- 3x socks*\n- **bold** [[Wiki|wiki link]]')
    expect(nodes.map(({ name, packed, quantity }) => [name, packed, quantity])).toEqual([
      ['stove', true, 1],
      ['fuel', false, 2],
      ['socks', true, 3],
      ['bold wiki link', false, 1],
    ])
  })

  it('handles space indents and outdents past several levels', () => {
    expect(shape(parseOutline('- a\n    - b\n        - c\n- d'))).toEqual([['a', [['b', ['c']]]], 'd'])
  })
})

describe('guessRoles and planImport', () => {
  const nodes = parseOutline(GLACIER)
  const roles = guessRoles(nodes)
  const rows = planImport(nodes, roles)

  it('guesses bags by name, categories by holding only items, and headings otherwise', () => {
    const byName = Object.fromEntries([...roles].map(([id, role]) => [findName(nodes, id), role]))
    expect(byName).toEqual({
      'Ski gear': 'heading',
      skis: 'category',
      bag: 'bag',
      essentials: 'category',
      gloves: 'category',
      tech: 'category',
      'boot bag': 'bag',
    })
  })

  it('gives each item its nearest category and bag', () => {
    expect(rows.find((row) => row.name === 'inreach')).toEqual({
      name: 'inreach', quantity: 1, packed: true, category: 'essentials', bag: 'bag',
    })
    expect(rows.find((row) => row.name === 'poles')).toMatchObject({ category: 'skis', bag: null })
    expect(rows.find((row) => row.name === '40L pack')).toMatchObject({ category: null, bag: 'bag' })
    expect(rows).toHaveLength(13)
  })

  it('follows the roles it is given', () => {
    const asCategory = new Map(roles)
    const bootBag = groupId(nodes, 'boot bag')
    asCategory.set(bootBag, 'category')
    expect(planImport(nodes, asCategory).find((row) => row.name === 'beacon')).toMatchObject({
      category: 'boot bag', bag: null,
    })
  })

  it('adds up items listed twice, packed only if every one was', () => {
    const twice = parseOutline('- socks*\n- tent\n- socks')
    expect(planImport(twice, guessRoles(twice))).toEqual([
      { name: 'socks', quantity: 2, packed: false, category: null, bag: null },
      { name: 'tent', quantity: 1, packed: false, category: null, bag: null },
    ])
  })
})

describe('applyImport', () => {
  const rows = () => {
    const nodes = parseOutline(GLACIER)
    return planImport(nodes, guessRoles(nodes))
  }

  it('makes a trip, keeping packed marks, reusing what the inventory has', () => {
    const library = libraryWith({ name: 'Beacon', weightG: 230 })
    addItem(library, { name: 'Boot bag', isBag: true })
    const summary = importSummary(library, rows())
    expect(summary).toMatchObject({ items: 13, newItems: 12, categories: 4, bags: 2, catalogBags: 1 })

    const trip = applyImport(library, rows(), { as: 'trip', name: 'Glacier', keepPacked: true }) as Trip
    expect(library.items).toHaveLength(2 + 12)
    // The categories are the trip's own; the inventory's stay as they were.
    expect(library.categories.map((c) => c.name)).toEqual(['Gear'])
    expect(library.items.slice(2).every((item) => item.categoryId === null)).toBe(true)
    expect(trip.categories.map((c) => c.name)).toEqual(['skis', 'essentials', 'gloves', 'tech'])
    const skins = trip.entries.find((entry) => entry.itemId === idOf(library, 'skins'))
    expect(skins?.categoryId).toBe(trip.categories[0]!.id)
    expect(trip.bags.map((bag) => bag.kind)).toEqual(['adhoc', 'catalog'])
    const beacon = trip.entries.find((entry) => entry.itemId === library.items[0]!.id)
    expect(beacon).toMatchObject({ packed: true, bagId: trip.bags[1]!.id })
    expect(trip.entries.filter((entry) => entry.packed)).toHaveLength(summary.packed)
    // The result is a valid library.
    expect(() => parseLibrary(serializeLibrary(library))).not.toThrow()
  })

  it('makes a template, which has nothing packed', () => {
    const library = libraryWith()
    const template = applyImport(library, rows(), { as: 'template', name: 'Glacier' })
    expect(library.templates).toEqual([template])
    expect(template.entries.every((entry) => !('packed' in entry))).toBe(true)
    expect(() => parseLibrary(serializeLibrary(library))).not.toThrow()
  })

  it('can drop packed marks from a trip', () => {
    const library = libraryWith()
    const trip = applyImport(library, rows(), { as: 'trip', name: 'Glacier', keepPacked: false }) as Trip
    expect(trip.entries.some((entry) => entry.packed)).toBe(false)
  })
})

function findName(nodes: OutlineNode[], id: string): string | undefined {
  for (const node of nodes) {
    if (node.id === id) return node.name
    const found = findName(node.children, id)
    if (found) return found
  }
  return undefined
}

function groupId(nodes: OutlineNode[], name: string): string {
  for (const node of nodes) {
    if (node.name === name) return node.id
    const found = node.children.length ? groupId(node.children, name) : ''
    if (found) return found
  }
  return ''
}
