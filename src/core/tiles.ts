import { shuffled, type Rng } from './rng.ts'

type Rank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9
type Four = 1 | 2 | 3 | 4
export type SuitFace = `${'d' | 'b' | 'c'}${Rank}`
export type WindFace = 'wE' | 'wS' | 'wW' | 'wN'
export type DragonFace = 'rR' | 'rG' | 'rW'
export type FlowerFace = `f${Four}`
export type SeasonFace = `s${Four}`
export type Face = SuitFace | WindFace | DragonFace | FlowerFace | SeasonFace
export type Pair = readonly [Face, Face]

const RANKS: readonly Rank[] = [1, 2, 3, 4, 5, 6, 7, 8, 9]
const FOURS: readonly Four[] = [1, 2, 3, 4]

export const SUIT_FACES: readonly SuitFace[] = (['d', 'b', 'c'] as const).flatMap((s) =>
  RANKS.map((n): SuitFace => `${s}${n}`),
)
export const HONOUR_FACES: readonly (WindFace | DragonFace)[] = ['wE', 'wS', 'wW', 'wN', 'rR', 'rG', 'rW']
export const FLOWER_FACES: readonly FlowerFace[] = FOURS.map((n): FlowerFace => `f${n}`)
export const SEASON_FACES: readonly SeasonFace[] = FOURS.map((n): SeasonFace => `s${n}`)
export const ALL_FACES: readonly Face[] = [...SUIT_FACES, ...HONOUR_FACES, ...FLOWER_FACES, ...SEASON_FACES]

/** Faces that match each other share a group: any flower matches any flower, any season any season. */
export type MatchGroup = Exclude<Face, FlowerFace | SeasonFace> | 'flower' | 'season'

const isFlower = (f: Face): f is FlowerFace => FLOWER_FACES.some((x) => x === f)
const isSeason = (f: Face): f is SeasonFace => SEASON_FACES.some((x) => x === f)

export function matchGroup(face: Face): MatchGroup {
  if (isFlower(face)) return 'flower'
  if (isSeason(face)) return 'season'
  return face
}

export const facesMatch = (a: Face, b: Face): boolean => matchGroup(a) === matchGroup(b)

/** Consecutive items as pairs: [a, b, c, d] gives [[a, b], [c, d]]; an odd last item is dropped. */
export function pairUp(faces: readonly Face[]): Pair[] {
  const out: Pair[] = []
  for (let i = 0; i + 1 < faces.length; i += 2) {
    const a = faces[i]
    const b = faces[i + 1]
    if (a !== undefined && b !== undefined) out.push([a, b])
  }
  return out
}

/**
 * The pairs to deal for a board of `pairCount` pairs (18, 36 or 72), as in the mockup:
 * 72 is the full 144-tile set; smaller boards take a random subset of the 34 basic
 * pairs plus one flower pair and one season pair.
 */
export function pickPairs(pairCount: number, rng: Rng): Pair[] {
  const basic: Pair[] = [...SUIT_FACES, ...HONOUR_FACES].map((f) => [f, f] as const)
  const flowers = pairUp(shuffled(FLOWER_FACES, rng))
  const seasons = pairUp(shuffled(SEASON_FACES, rng))
  if (pairCount === 72) return [...basic, ...basic, ...flowers, ...seasons]
  const bonus = [...flowers.slice(0, 1), ...seasons.slice(0, 1)]
  if (pairCount > basic.length + bonus.length) throw new Error(`Cannot pick ${pairCount} pairs`)
  return shuffled([...basic, ...bonus], rng).slice(0, pairCount)
}
