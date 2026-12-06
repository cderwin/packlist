/**
 * Matching and ordering a dropdown's options as someone types (AppSelect). Each use of the dropdown configures how
 * loosely typed text matches and what's offered first (SuggestConfig), since what's "smart" depends on the field.
 */

export interface SelectOption {
  /** What's picked; '' is a fine value (e.g. "No bag"). */
  value: string
  label: string
  /** Shown after the label, quieter (a weight, a note). */
  hint?: string | undefined
  /** Options sharing a group are shown under it when nothing has been typed. */
  group?: string | undefined
  /** Text the option also matches on without showing it (e.g. an item's category). */
  keywords?: string | undefined
  /** Breaks ties between equally good matches, higher first (e.g. how many lists use an item). */
  weight?: number | undefined
}

export interface SuggestConfig {
  /**
   * How loosely typed text matches a label. Always, in order of preference: the whole label, its start, the start of
   * a word in it. 'substring' adds anywhere in it; 'fuzzy' adds its letters in order ("bcn" finds "Beacon").
   */
  match?: 'prefix' | 'substring' | 'fuzzy'
  /** Remember picks under this name, and offer the latest first (see recent.ts). */
  recent?: string | undefined
  /** At most this many matches are shown while searching. */
  limit?: number | undefined
}

/** Where typed text matched in a label, as [start, end) ranges to highlight. */
export type Ranges = [number, number][]

export interface Row {
  option: SelectOption
  ranges: Ranges
}

export interface Section {
  /** null: no heading. */
  label: string | null
  rows: Row[]
}

/** How good a match is: lower is better. */
const Tier = { Exact: 0, Prefix: 1, WordStart: 2, Substring: 3, Fuzzy: 4, Keyword: 5 } as const
type Tier = (typeof Tier)[keyof typeof Tier]

const LOOSENESS: Record<NonNullable<SuggestConfig['match']>, Tier> = {
  prefix: Tier.WordStart,
  substring: Tier.Substring,
  fuzzy: Tier.Fuzzy,
}

/** How well a label matches typed text (lower is better), and where; null when it doesn't. */
export function matchLabel(label: string, query: string, loosest: Tier = Tier.Fuzzy): { tier: Tier; ranges: Ranges } | null {
  const text = label.toLowerCase()
  const q = query.trim().toLowerCase()
  if (q === '') return { tier: Tier.Exact, ranges: [] }
  const whole: Ranges = [[0, q.length]]
  if (text === q) return { tier: Tier.Exact, ranges: whole }
  if (text.startsWith(q)) return { tier: Tier.Prefix, ranges: whole }
  const wordStart = text.search(new RegExp(`(?<=[^\\p{L}\\p{N}])${escape(q)}`, 'u'))
  if (wordStart >= 0) return { tier: Tier.WordStart, ranges: [[wordStart, wordStart + q.length]] }
  if (loosest < Tier.Substring) return null
  const at = text.indexOf(q)
  if (at >= 0) return { tier: Tier.Substring, ranges: [[at, at + q.length]] }
  if (loosest < Tier.Fuzzy) return null
  // Letters in order, possibly with gaps; spaces typed don't need to match anything.
  const ranges: Ranges = []
  let from = 0
  for (const letter of q.replace(/\s+/g, '')) {
    const found = text.indexOf(letter, from)
    if (found < 0) return null
    const last = ranges.at(-1)
    if (last && last[1] === found) last[1] = found + 1
    else ranges.push([found, found + 1])
    from = found + 1
  }
  return { tier: Tier.Fuzzy, ranges }
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * The options to show for typed text. Nothing typed: the recent picks (when there are enough options to make that
 * worth it), then every option under its group, in the order given. Something typed: the matches, best first, then
 * by weight, then in the order given.
 */
export function suggest(
  options: readonly SelectOption[],
  query: string,
  config: SuggestConfig = {},
  recent: readonly string[] = [],
): Section[] {
  if (query.trim() === '') return browse(options, recent)
  const loosest = LOOSENESS[config.match ?? 'fuzzy']
  const matches = options.flatMap((option, index) => {
    const match =
      matchLabel(option.label, query, loosest) ??
      (option.keywords && matchLabel(option.keywords, query, Tier.Substring) ? { tier: Tier.Keyword, ranges: [] } : null)
    return match ? [{ option, index, ...match }] : []
  })
  matches.sort((a, b) => a.tier - b.tier || (b.option.weight ?? 0) - (a.option.weight ?? 0) || a.index - b.index)
  const rows = matches.slice(0, config.limit ?? Infinity).map(({ option, ranges }) => ({ option, ranges }))
  return rows.length > 0 ? [{ label: null, rows }] : []
}

/** Below this many options, a "Recent" group would just repeat what's in plain sight. */
const RECENT_FROM = 8
const RECENT_COUNT = 3

function browse(options: readonly SelectOption[], recent: readonly string[]): Section[] {
  const sections: Section[] = []
  if (options.length >= RECENT_FROM) {
    const byValue = new Map(options.map((option) => [option.value, option]))
    const rows = recent.flatMap((value) => byValue.get(value) ?? []).slice(0, RECENT_COUNT)
    if (rows.length > 0) sections.push({ label: 'Recent', rows: rows.map((option) => ({ option, ranges: [] })) })
  }
  // Groups in the order they first appear.
  const groups = new Map<string | null, Row[]>()
  for (const option of options) {
    const label = option.group ?? null
    if (!groups.has(label)) groups.set(label, [])
    groups.get(label)!.push({ option, ranges: [] })
  }
  return [...sections, ...[...groups].map(([label, rows]) => ({ label, rows }))]
}

/** A label cut into pieces, marking the matched ones (to highlight them). */
export function highlight(label: string, ranges: Ranges): { text: string; matched: boolean }[] {
  const pieces: { text: string; matched: boolean }[] = []
  let at = 0
  for (const [start, end] of ranges) {
    if (start > at) pieces.push({ text: label.slice(at, start), matched: false })
    pieces.push({ text: label.slice(start, end), matched: true })
    at = end
  }
  if (at < label.length) pieces.push({ text: label.slice(at), matched: false })
  return pieces
}
