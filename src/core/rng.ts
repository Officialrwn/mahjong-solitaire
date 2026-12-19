/** A random source returning numbers in [0, 1), like Math.random. */
export type Rng = () => number

/** Small seeded generator (mulberry32) for reproducible deals in tests. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const randomInt = (rng: Rng, n: number): number => Math.floor(rng() * n)

/** A shuffled copy: draws the items one by one in random order. */
export function shuffled<T>(items: readonly T[], rng: Rng): T[] {
  const pool = items.slice()
  const out: T[] = []
  while (pool.length > 0) out.push(...pool.splice(randomInt(rng, pool.length), 1))
  return out
}
