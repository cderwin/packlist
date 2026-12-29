import * as v from 'valibot'

/**
 * The library: everything the app stores, as one document. Its schemas here are the source of truth for its types
 * and validate it wherever it comes from outside the app's own code (browser storage, an imported file).
 *
 * Templates and trips refer to inventory items by id rather than copying them, so an item's weight or name is edited
 * in one place. Items that lists still use are archived rather than deleted (see `removeItem`).
 */

/** The stored document's version. Changing the schema means bumping it and adding a migration (./migrations). */
export const LIBRARY_VERSION = 4

const Id = v.pipe(v.string(), v.nonEmpty())
const Name = v.pipe(v.string(), v.trim(), v.nonEmpty('Names can’t be empty'))
const Grams = v.nullable(v.pipe(v.number(), v.finite(), v.minValue(0)))
const Quantity = v.pipe(v.number(), v.integer(), v.minValue(0))
const IsoDate = v.nullable(v.pipe(v.string(), v.isoDate()))

/** A category of the inventory's, or of one list's: each has its own set, unrelated to the others. */
export const CategorySchema = v.object({
  id: Id,
  name: Name,
})

export const ItemSchema = v.object({
  id: Id,
  name: Name,
  /** One of the inventory's categories (lists sort their entries into their own); null: uncategorized. */
  categoryId: v.nullable(Id),
  /** Weight of one, in grams; null when unknown. */
  weightG: Grams,
  notes: v.string(),
  /** A pack, duffel or other bag: lists can carry items in it (see ListBag). */
  isBag: v.boolean(),
  /** Worn rather than carried (boots, base layers): left out of base weight. */
  worn: v.boolean(),
  /** Used up on the trip (food, fuel): left out of base weight. */
  consumable: v.boolean(),
  /** Runs on a battery that needs charging before a trip (headlamp, phone, beacon). */
  chargeable: v.boolean(),
  /** Retired gear: hidden from pickers and left out of new trips, but still shown in the lists that use it. */
  archived: v.boolean(),
})

/**
 * A bag in a template or trip. A catalog bag is one of the inventory's bag items (its weight counts toward the
 * list's); an ad hoc bag is just a name ("boot bag", "carried").
 */
export const ListBagSchema = v.variant('kind', [
  v.object({ kind: v.literal('catalog'), id: Id, itemId: Id }),
  v.object({ kind: v.literal('adhoc'), id: Id, name: Name }),
])

/** An item on a list. A list has at most one entry per item; `quantity` covers multiples. */
export const TemplateEntrySchema = v.object({
  itemId: Id,
  quantity: Quantity,
  /** One of the list's own categories; null: uncategorized. */
  categoryId: v.nullable(Id),
  /** One of the list's bags; null: not assigned to a bag. */
  bagId: v.nullable(Id),
})

export const TripEntrySchema = v.object({
  ...TemplateEntrySchema.entries,
  packed: v.boolean(),
})

export const TemplateSchema = v.object({
  id: Id,
  name: Name,
  description: v.string(),
  categories: v.array(CategorySchema),
  bags: v.array(ListBagSchema),
  entries: v.array(TemplateEntrySchema),
})

/** What's being done with a trip's list, which is how its page opens. Templates are only ever edited. */
export const TripStateSchema = v.picklist(['editing', 'packing'])

export const TripSchema = v.object({
  id: Id,
  name: Name,
  startDate: IsoDate,
  endDate: IsoDate,
  notes: v.string(),
  state: TripStateSchema,
  /** The templates the trip was started from. A trip is a copy: later changes to them don't reach it. */
  templateIds: v.array(Id),
  categories: v.array(CategorySchema),
  bags: v.array(ListBagSchema),
  entries: v.array(TripEntrySchema),
  createdAt: v.pipe(v.string(), v.isoTimestamp()),
})

export type Category = v.InferOutput<typeof CategorySchema>
export type Item = v.InferOutput<typeof ItemSchema>
export type ListBag = v.InferOutput<typeof ListBagSchema>
export type TemplateEntry = v.InferOutput<typeof TemplateEntrySchema>
export type TripEntry = v.InferOutput<typeof TripEntrySchema>
export type Template = v.InferOutput<typeof TemplateSchema>
export type TripState = v.InferOutput<typeof TripStateSchema>
export type Trip = v.InferOutput<typeof TripSchema>

/** What templates and trips share: categories and bags of their own, and entries that may sit in them. */
export interface PackingList {
  categories: Category[]
  bags: ListBag[]
  entries: TemplateEntry[]
}

interface LibraryShape {
  /** The inventory's. */
  categories: Category[]
  items: Item[]
  templates: Template[]
  trips: Trip[]
}

/** Every id a document refers to must exist: a dangling reference is a broken document, not a missing item. */
export function referenceProblems(library: LibraryShape): string[] {
  const problems: string[] = []
  const categoryIds = new Set(library.categories.map((category) => category.id))
  const items = new Map(library.items.map((item) => [item.id, item]))
  for (const item of library.items) {
    if (item.categoryId !== null && !categoryIds.has(item.categoryId)) {
      problems.push(`Item “${item.name}” has an unknown category`)
    }
  }
  const lists = [
    ...library.templates.map((template) => ['Template', template] as const),
    ...library.trips.map((trip) => ['Trip', trip] as const),
  ]
  for (const [kind, list] of lists) {
    const listCategoryIds = new Set(list.categories.map((category) => category.id))
    const bagIds = new Set(list.bags.map((bag) => bag.id))
    const seen = new Set<string>()
    for (const bag of list.bags) {
      if (bag.kind === 'catalog' && !items.get(bag.itemId)?.isBag) {
        problems.push(`${kind} “${list.name}” has a bag that isn’t a bag in the inventory`)
      }
    }
    for (const entry of list.entries) {
      if (!items.has(entry.itemId)) problems.push(`${kind} “${list.name}” lists an unknown item`)
      if (seen.has(entry.itemId)) problems.push(`${kind} “${list.name}” lists an item twice`)
      if (entry.categoryId !== null && !listCategoryIds.has(entry.categoryId)) {
        problems.push(`${kind} “${list.name}” has an unknown category`)
      }
      if (entry.bagId !== null && !bagIds.has(entry.bagId)) problems.push(`${kind} “${list.name}” has an unknown bag`)
      seen.add(entry.itemId)
    }
  }
  return problems
}

export const LibrarySchema = v.pipe(
  v.object({
    version: v.literal(LIBRARY_VERSION),
    /** The inventory's categories. */
    categories: v.array(CategorySchema),
    items: v.array(ItemSchema),
    templates: v.array(TemplateSchema),
    trips: v.array(TripSchema),
  }),
  v.rawCheck(({ dataset, addIssue }) => {
    if (!dataset.typed) return
    for (const message of referenceProblems(dataset.value)) addIssue({ message })
  }),
)

export type Library = v.InferOutput<typeof LibrarySchema>
