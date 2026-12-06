/** A new random id for a library record. */
export function newId(): string {
  return crypto.randomUUID()
}
