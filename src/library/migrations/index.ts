import { LIBRARY_VERSION } from '../schema'
import { v1 } from './v1'
import { v2 } from './v2'
import { v3 } from './v3'

/**
 * Migrations of the stored library document. `migrations[n]` upgrades a version-n document to version n + 1; loading
 * a document (from storage or an imported file) runs every step from its version up to LIBRARY_VERSION, then
 * validates it. To change the schema: bump LIBRARY_VERSION, add the step from the old version here (in its own
 * module, e.g. `./v1.ts`), and test it with a real old document. Never edit a released step.
 */

/** A stored document of some version: only `version` is known. */
export type StoredDocument = { version: number } & Record<string, unknown>

export type Migration = (document: StoredDocument) => StoredDocument

export const migrations: Readonly<Record<number, Migration>> = { 1: v1, 2: v2, 3: v3 }

export class MigrationError extends Error {}

/** Upgrade a stored document to `target`, one step at a time. */
export function migrate(
  document: unknown,
  steps: Readonly<Record<number, Migration>> = migrations,
  target: number = LIBRARY_VERSION,
): unknown {
  if (typeof document !== 'object' || document === null || !('version' in document)) {
    throw new MigrationError('Not a packlist library (it has no version)')
  }
  let current = document as StoredDocument
  if (!Number.isInteger(current.version) || current.version < 1) {
    throw new MigrationError(`Unknown library version: ${String(current.version)}`)
  }
  if (current.version > target) {
    throw new MigrationError(`This library is from a newer version of packlist (version ${current.version})`)
  }
  while (current.version < target) {
    const step = steps[current.version]
    if (!step) throw new MigrationError(`No migration from library version ${current.version}`)
    const next = step(current)
    if (next.version !== current.version + 1) {
      throw new MigrationError(`The migration from version ${current.version} produced version ${next.version}`)
    }
    current = next
  }
  return current
}
