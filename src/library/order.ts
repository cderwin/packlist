/**
 * Where to put something that's been dragged: next to a neighbor it was dropped beside, by id. Placing it next to a
 * neighbor (rather than at an index) keeps the order right when the view shows only some of the things, as a
 * filtered or grouped view does. null: no neighbor (dropped into an empty group), so it keeps its place.
 */
export type Placement = { before: string } | { after: string } | null

/**
 * The placement for something dropped at `index` among `shown` (the ids in the group it was dropped into, in order,
 * possibly including itself).
 */
export function placementAt(shown: readonly string[], id: string, index: number): Placement {
  const others = shown.filter((other) => other !== id)
  const next = others[index]
  if (next !== undefined) return { before: next }
  const previous = others[Math.min(index, others.length) - 1]
  return previous === undefined ? null : { after: previous }
}

/** Move the thing with `id` in `things` to its placement. Does nothing if it, or the neighbor, isn't there. */
export function moveTo<T>(things: T[], idOf: (thing: T) => string, id: string, placement: Placement): void {
  if (placement === null) return
  const neighbor = 'before' in placement ? placement.before : placement.after
  if (neighbor === id) return
  const from = things.findIndex((thing) => idOf(thing) === id)
  if (from < 0 || !things.some((thing) => idOf(thing) === neighbor)) return
  const [thing] = things.splice(from, 1)
  const at = things.findIndex((other) => idOf(other) === neighbor)
  things.splice('before' in placement ? at : at + 1, 0, thing!)
}
