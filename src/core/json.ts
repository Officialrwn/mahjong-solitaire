/** Guards for reading untrusted JSON (a saved game, saved settings) without casts. */
export type JsonRecord = Readonly<Record<string, unknown>>

export const isRecord = (v: unknown): v is JsonRecord => typeof v === 'object' && v !== null && !Array.isArray(v)

/** An own property only, so keys like `__proto__` or `constructor` never reach the prototype. */
export const field = (o: JsonRecord, key: string): unknown => (Object.hasOwn(o, key) ? o[key] : undefined)

/** A whole number from 0 up to Number.MAX_SAFE_INTEGER. */
export const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0

export const isBoolean = (v: unknown): v is boolean => typeof v === 'boolean'

/** The array's items, or null when it isn't an array or is longer than `max`. */
export function listOf(v: unknown, max: number): readonly unknown[] | null {
  if (!Array.isArray(v) || v.length > max) return null
  const items: readonly unknown[] = v
  return items
}
