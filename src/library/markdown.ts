import { addCategory, addItem } from './items'
import { createTemplate, createTrip } from './lists'
import { newId } from './ids'
import type { Item, Library, ListBag, Template, Trip } from './schema'

/**
 * Importing a packing list written as a Markdown outline (nested bullets, as in an Obsidian note):
 *
 *     Ski gear:
 *     - bag
 *         - essentials
 *             - headlamp*
 *             - 2x batteries
 *     - boot bag
 *         - beacon*
 *
 * Leaves are items; a trailing `*` or a `[x]` checkbox marks one packed, and `2x` / `x2` gives a quantity. Groups
 * (bullets with children, and plain lines such as `Ski gear:` that head the bullets after them) are given a role:
 * a bag the items under it go in, a category they belong to, or just a heading.
 */

export interface OutlineNode {
  /** Unique within an outline. */
  id: string
  name: string
  packed: boolean
  quantity: number
  children: OutlineNode[]
}

const BULLET = /^(\s*)(?:[-*+]|\d+[.)])(?:\s+\[([ xX])\])?(?:\s+(.*))?$/
const TAB_WIDTH = 4

function indentOf(whitespace: string): number {
  return whitespace.replace(/\t/g, ' '.repeat(TAB_WIDTH)).length
}

/** A bullet's or heading's text, cleaned up: its name, whether it's marked packed, and its quantity. */
function readText(text: string, checked: boolean): Pick<OutlineNode, 'name' | 'packed' | 'quantity'> {
  let name = text.trim()
  let packed = checked
  if (/\*+$/.test(name) && !/\*\*[^*]+\*\*$/.test(name)) {
    packed = true
    name = name.replace(/\s*\*+$/, '')
  }
  name = name
    .replace(/\*\*(.+?)\*\*/g, '$1') // bold
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]+)\]\]/g, '$1') // [[wiki links]]
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1') // [links](...)
    .replace(/:$/, '')
    .trim()
  let quantity = 1
  const leading = /^(\d+)\s*[x×]\s+(.+)$/i.exec(name)
  const trailing = /^(.+?)\s+[x×]\s*(\d+)$/i.exec(name)
  if (leading) [quantity, name] = [Number(leading[1]), leading[2]!]
  else if (trailing) [name, quantity] = [trailing[1]!, Number(trailing[2])]
  return { name, packed, quantity }
}

/** Parse an outline. Empty bullets and blank lines are skipped. */
export function parseOutline(markdown: string): OutlineNode[] {
  const roots: OutlineNode[] = []
  const headings = new Set<string>()
  // The open groups a deeper bullet nests under, with their indents; a heading opens one at indent -1.
  let stack: { node: OutlineNode; indent: number }[] = []
  markdown.split(/\r?\n/).forEach((line, index) => {
    const id = String(index + 1)
    const bullet = BULLET.exec(line)
    if (!bullet) {
      const heading = line.replace(/^#+\s*/, '').trim()
      if (heading === '' || /^[-*_]{3,}$/.test(heading)) return
      const node = { id, ...readText(heading, false), children: [] }
      roots.push(node)
      headings.add(id)
      stack = [{ node, indent: -1 }]
      return
    }
    const text = bullet[3]?.trim() ?? ''
    if (text === '' || text === '*') return
    const indent = indentOf(bullet[1]!)
    const node = { id, ...readText(text, bullet[2] === 'x' || bullet[2] === 'X'), children: [] }
    while (stack.length > 0 && stack[stack.length - 1]!.indent >= indent) stack.pop()
    const parent = stack[stack.length - 1]?.node
    ;(parent ? parent.children : roots).push(node)
    stack.push({ node, indent })
  })
  // A heading with nothing under it ("to pack:" with an empty bullet) isn't an item.
  return roots.filter((node) => node.children.length > 0 || !headings.has(node.id))
}

export type GroupRole = 'bag' | 'category' | 'heading'

const BAG_WORDS = /\b(bags?|packs?|backpacks?|duffels?|duffles?|carry-?on|suitcases?|luggage)\b/i

/**
 * A guess at a group's role: named like a bag → bag; only items under it → category; otherwise just a heading
 * (its subgroups say more).
 */
export function guessRole(node: OutlineNode): GroupRole {
  if (BAG_WORDS.test(node.name)) return 'bag'
  if (node.children.every((child) => child.children.length === 0)) return 'category'
  return 'heading'
}

/** Every group in an outline, depth first. */
export function groupsOf(nodes: readonly OutlineNode[]): OutlineNode[] {
  return nodes.flatMap((node) => (node.children.length > 0 ? [node, ...groupsOf(node.children)] : []))
}

export function guessRoles(nodes: readonly OutlineNode[]): Map<string, GroupRole> {
  return new Map(groupsOf(nodes).map((node) => [node.id, guessRole(node)]))
}

/** One item to import, with the nearest category and bag above it. */
export interface ImportRow {
  name: string
  quantity: number
  packed: boolean
  category: string | null
  bag: string | null
}

/** The items an outline imports, given each group's role. Items listed more than once add up. */
export function planImport(nodes: readonly OutlineNode[], roles: ReadonlyMap<string, GroupRole>): ImportRow[] {
  const rows = new Map<string, ImportRow>()
  const walk = (node: OutlineNode, category: string | null, bag: string | null) => {
    if (node.children.length === 0) {
      const key = node.name.toLowerCase()
      const existing = rows.get(key)
      if (existing) {
        existing.quantity += node.quantity
        existing.packed &&= node.packed
      } else {
        rows.set(key, { name: node.name, quantity: node.quantity, packed: node.packed, category, bag })
      }
      return
    }
    const role = roles.get(node.id) ?? guessRole(node)
    for (const child of node.children) {
      walk(child, role === 'category' ? node.name : category, role === 'bag' ? node.name : bag)
    }
  }
  for (const node of nodes) walk(node, null, null)
  return [...rows.values()]
}

const byName = <T extends { name: string }>(things: readonly T[], name: string) =>
  things.find((thing) => thing.name.toLowerCase() === name.toLowerCase())

/** What an import would add to the library, for the preview. */
export function importSummary(library: Library, rows: readonly ImportRow[]) {
  const live = library.items.filter((item) => !item.archived)
  const categories = new Set(rows.map((row) => row.category).filter((name) => name !== null))
  const bags = new Set(rows.map((row) => row.bag).filter((name) => name !== null))
  return {
    items: rows.length,
    newItems: rows.filter((row) => !byName(live, row.name)).length,
    categories: categories.size,
    newCategories: [...categories].filter((name) => !byName(library.categories, name)).length,
    bags: bags.size,
    catalogBags: [...bags].filter((name) => byName(live, name)?.isBag).length,
    packed: rows.filter((row) => row.packed).length,
  }
}

export interface ImportOptions {
  /** What to make of the list. */
  as: 'template' | 'trip'
  name: string
  /** For a trip: keep the outline's packed marks (otherwise nothing starts packed). */
  keepPacked?: boolean
}

/**
 * Import rows into the library as a new template or trip. Items and categories are matched by name (ignoring case)
 * and created when missing; a bag matching one of the inventory's bags is that catalog bag, any other is ad hoc.
 */
export function applyImport(library: Library, rows: readonly ImportRow[], options: ImportOptions): Template | Trip {
  const live = () => library.items.filter((item) => !item.archived)
  const categoryId = (name: string | null) =>
    name === null ? null : (byName(library.categories, name) ?? addCategory(library, name)).id

  const bags = new Map<string, ListBag>()
  const bagId = (name: string | null) => {
    if (name === null) return null
    const key = name.toLowerCase()
    if (!bags.has(key)) {
      const catalog = live().find((item) => item.isBag && item.name.toLowerCase() === key)
      bags.set(key, catalog ? { kind: 'catalog', id: newId(), itemId: catalog.id } : { kind: 'adhoc', id: newId(), name })
    }
    return bags.get(key)!.id
  }

  const entries = rows.map((row) => {
    const item: Item = byName(live(), row.name) ?? addItem(library, { name: row.name, categoryId: categoryId(row.category) })
    return { itemId: item.id, quantity: row.quantity, bagId: bagId(row.bag), packed: row.packed }
  })

  if (options.as === 'template') {
    const template = createTemplate(library, { name: options.name })
    template.bags = [...bags.values()]
    template.entries = entries.map(({ packed: _packed, ...entry }) => entry)
    return template
  }
  const trip = createTrip(library, { name: options.name })
  trip.bags = [...bags.values()]
  trip.entries = entries.map((entry) => ({ ...entry, packed: options.keepPacked !== false && entry.packed }))
  return trip
}
