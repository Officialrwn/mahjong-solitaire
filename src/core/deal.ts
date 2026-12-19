import { randomInt, shuffled, type Rng } from './rng.ts'
import { matchGroup, pairUp, type Face, type Pair } from './tiles.ts'
import type { Position } from './layouts.ts'
import { isFree } from './rules.ts'

export interface Deal {
  /** Face for each position, by index. */
  readonly faces: Face[]
  /** Index pairs in an order that clears the board: a guaranteed solution. */
  readonly order: [number, number][]
}

const MAX_TRIES = 400

interface Slot extends Position {
  readonly index: number
}

/** One attempt: put each pair on two currently free positions and remove them. Null on a dead end. */
function tryDeal(positions: readonly Position[], pairs: readonly Pair[], rng: Rng): Deal | null {
  let left: Slot[] = positions.map((p, index) => ({ x: p.x, y: p.y, layer: p.layer, index }))
  const faces: Face[] = []
  const order: [number, number][] = []
  for (const [fa, fb] of shuffled(pairs, rng)) {
    const free = left.filter((s) => isFree(s, left))
    const a = free.splice(randomInt(rng, free.length), 1)[0]
    const b = free[randomInt(rng, free.length)]
    if (!a || !b) return null
    faces[a.index] = fa
    faces[b.index] = fb
    order.push([a.index, b.index])
    left = left.filter((s) => s !== a && s !== b)
  }
  return { faces, order }
}

/**
 * A winnable deal of `pairs` on `positions`, made by removing pairs of free positions
 * from the full board (retrying dead ends a bounded number of times). Null if every try
 * hit a dead end.
 */
export function dealPairs(positions: readonly Position[], pairs: readonly Pair[], rng: Rng): Deal | null {
  if (pairs.length * 2 !== positions.length) throw new Error('Need exactly one pair per two positions')
  for (let i = 0; i < MAX_TRIES; i++) {
    const deal = tryDeal(positions, pairs, rng)
    if (deal) return deal
  }
  return null
}

/** The given faces as pairs of matching faces (same multiset). */
export function pairsOfFaces(faces: readonly Face[]): Pair[] {
  const groups = new Map<string, Face[]>()
  for (const f of faces) groups.set(matchGroup(f), [...(groups.get(matchGroup(f)) ?? []), f])
  return [...groups.values()].flatMap(pairUp)
}

/** A winnable re-deal of the same faces on the same positions, or null if none was found or a match group is odd. */
export function reshuffle(positions: readonly Position[], faces: readonly Face[], rng: Rng): Deal | null {
  const pairs = pairsOfFaces(faces)
  return pairs.length * 2 === positions.length ? dealPairs(positions, pairs, rng) : null
}
