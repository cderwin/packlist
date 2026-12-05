import * as v from 'valibot'
import { migrate, MigrationError } from './migrations'
import { LIBRARY_VERSION, LibrarySchema, type Library } from './schema'

/** Reading and writing the library as JSON: in browser storage, and as exported files. */

/** The browser-storage key the library is kept under. */
export const STORAGE_KEY = 'packlist:library'

/** The part of the Web Storage API the library uses (tests pass a fake). */
export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>

export function emptyLibrary(): Library {
  return { version: LIBRARY_VERSION, categories: [], items: [], templates: [], trips: [] }
}

/** A document that can't be read as a library; the message says why, for people. */
export class LibraryFormatError extends Error {}

/** Read a library from JSON (stored, or an exported file): parse, migrate to the current version, validate. */
export function parseLibrary(json: string): Library {
  let document: unknown
  try {
    document = JSON.parse(json)
  } catch {
    throw new LibraryFormatError('Not a packlist library (it isn’t JSON)')
  }
  try {
    document = migrate(document)
  } catch (error) {
    if (error instanceof MigrationError) throw new LibraryFormatError(error.message)
    throw error
  }
  const result = v.safeParse(LibrarySchema, document)
  if (!result.success) {
    const problems = result.issues.slice(0, 3).map((issue) => {
      const path = v.getDotPath(issue)
      return path ? `${path}: ${issue.message}` : issue.message
    })
    throw new LibraryFormatError(`Not a valid packlist library: ${problems.join('; ')}`)
  }
  return result.output
}

export function serializeLibrary(library: Library): string {
  return JSON.stringify(library)
}

export interface LoadResult {
  library: Library
  /** Why the stored library couldn't be read, for people; null when it loaded (or there was none yet). */
  error: string | null
}

/**
 * Load the library from storage. One that can't be read is set aside under a backup key rather than lost (the app
 * then starts empty, and its next save would overwrite the original).
 */
export function loadLibrary(storage: KeyValueStorage, now: Date = new Date()): LoadResult {
  const json = storage.getItem(STORAGE_KEY)
  if (json === null) return { library: emptyLibrary(), error: null }
  try {
    return { library: parseLibrary(json), error: null }
  } catch (error) {
    if (!(error instanceof LibraryFormatError)) throw error
    const backupKey = `${STORAGE_KEY}:unreadable:${now.toISOString()}`
    storage.setItem(backupKey, json)
    return {
      library: emptyLibrary(),
      error: `Your saved data couldn’t be read, so packlist started empty. ${error.message}. The old data was kept in browser storage under “${backupKey}”.`,
    }
  }
}

/** The file name an export is saved as, e.g. packlist-2026-12-04.json. */
export function exportFileName(now: Date = new Date()): string {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
  return `packlist-${local.toISOString().slice(0, 10)}.json`
}
