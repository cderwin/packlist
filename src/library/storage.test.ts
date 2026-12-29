import { describe, expect, it } from 'vitest'
import { migrate, MigrationError } from './migrations'
import { createTemplate } from './lists'
import { LibraryFormatError, loadLibrary, parseLibrary, serializeLibrary, STORAGE_KEY } from './storage'
import { idOf, libraryWith, memoryStorage } from './testing'

function sampleLibrary() {
  const library = libraryWith({ name: 'Beacon', weightG: 230 }, { name: 'Pack', isBag: true, weightG: 900 })
  const template = createTemplate(library, { name: 'Ski day' })
  template.bags.push({ kind: 'catalog', id: 'b1', itemId: idOf(library, 'Pack') })
  template.entries.push({ itemId: idOf(library, 'Beacon'), quantity: 1, categoryId: null, bagId: 'b1' })
  return library
}

describe('parseLibrary', () => {
  it('reads what serializeLibrary writes', () => {
    const library = sampleLibrary()
    expect(parseLibrary(serializeLibrary(library))).toEqual(library)
  })

  it.each([
    ['not JSON', 'nope', /isn’t JSON/],
    ['no version', '{}', /no version/],
    ['a newer version', '{"version": 99}', /newer version/],
    ['a missing field', '{"version": 1, "items": []}', /categories/],
  ])('rejects %s', (_, json, message) => {
    expect(() => parseLibrary(json)).toThrow(LibraryFormatError)
    expect(() => parseLibrary(json)).toThrow(message)
  })

  it('rejects references to things that don’t exist', () => {
    const library = sampleLibrary()
    library.templates[0]!.entries.push({ itemId: 'gone', quantity: 1, categoryId: null, bagId: 'nope' })
    library.templates[0]!.bags.push({ kind: 'catalog', id: 'b2', itemId: idOf(library, 'Beacon') })
    const message = (() => {
      try {
        parseLibrary(serializeLibrary(library))
        return 'parsed'
      } catch (error) {
        return (error as Error).message
      }
    })()
    expect(message).toMatch(/lists an unknown item/)
    expect(message).toMatch(/has an unknown bag/)
    expect(message).toMatch(/isn’t a bag/)
  })
})

describe('a list’s categories', () => {
  it('have to be its own, not the inventory’s', () => {
    const library = sampleLibrary()
    library.templates[0]!.entries[0]!.categoryId = library.categories[0]!.id
    expect(() => parseLibrary(serializeLibrary(library))).toThrow(/“Ski day” has an unknown category/)
  })
})

describe('loadLibrary', () => {
  it('starts empty when nothing is stored', () => {
    expect(loadLibrary(memoryStorage())).toMatchObject({ library: { items: [] }, error: null })
  })

  it('loads what was stored', () => {
    const library = sampleLibrary()
    const storage = memoryStorage({ [STORAGE_KEY]: serializeLibrary(library) })
    expect(loadLibrary(storage)).toEqual({ library, error: null })
  })

  it('sets aside a stored library it can’t read', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: '{"version": 99}' })
    const { library, error } = loadLibrary(storage, new Date('2026-12-04T12:00:00Z'))
    const backupKey = `${STORAGE_KEY}:unreadable:2026-12-04T12:00:00.000Z`
    expect(library.items).toEqual([])
    expect(error).toContain(backupKey)
    expect(storage.data.get(backupKey)).toBe('{"version": 99}')
  })
})

describe('migrate', () => {
  const steps = {
    1: (doc: { version: number } & Record<string, unknown>) => ({ ...doc, version: 2, gear: doc['items'] }),
    2: ({ gear, ...doc }: { version: number } & Record<string, unknown>) => ({ ...doc, version: 3, items: gear }),
  }

  it('runs each step up to the target', () => {
    expect(migrate({ version: 1, items: ['a'] }, steps, 3)).toEqual({ version: 3, items: ['a'] })
  })

  it('leaves a current document alone', () => {
    const document = { version: 3, items: [] }
    expect(migrate(document, steps, 3)).toBe(document)
  })

  it('fails without a step', () => {
    expect(() => migrate({ version: 1 }, {}, 2)).toThrow(MigrationError)
  })
})
