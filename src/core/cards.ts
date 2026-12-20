import { field, isRecord, listOf } from './json.ts'
import { MAX_PEOPLE } from './family.ts'
import { randomInt, type Rng } from './rng.ts'

/** A card comes every CARD_EVERY-th match. */
export const CARD_EVERY = 5

/**
 * Whether this match brings a family card: every 5th match, and the last pair.
 * `matchNumber`: pairs matched in this game, this one included; `pairsLeft`: pairs still on the board after it.
 */
export const isCardMatch = (matchNumber: number, pairsLeft: number): boolean =>
  matchNumber > 0 && (matchNumber % CARD_EVERY === 0 || pairsLeft === 0)

/** Who has had a card in the current round, so nobody comes back until everyone has been shown (across games). */
export interface Rotation {
  /** Ids shown this round, in order. */
  readonly shown: readonly string[]
}

export const EMPTY_ROTATION: Rotation = { shown: [] }

/**
 * The next person to show and the rotation after it. Picks at random among those not yet shown this
 * round; when everyone has been, a new round starts, and its first pick is never the person just shown.
 * Ids no longer in the family are forgotten. Null when the family is empty.
 */
export function nextPerson(rotation: Rotation, ids: readonly string[], rng: Rng): { id: string; rotation: Rotation } | null {
  if (ids.length === 0) return null
  const shown = rotation.shown.filter((id) => ids.includes(id))
  const fresh = ids.filter((id) => !shown.includes(id))
  const last = shown.at(-1)
  const round = fresh.length > 0 ? shown : []
  const pool = fresh.length > 0 ? fresh : ids.length > 1 ? ids.filter((id) => id !== last) : ids
  const id = pool[randomInt(rng, pool.length)]
  if (id === undefined) return null
  return { id, rotation: { shown: [...round, id] } }
}

/** The family part of what is saved: the rotation, and who has had a card in the game in progress. */
export interface CardProgress {
  readonly rotation: Rotation
  /** Ids shown in this game, in order, without repeats (for the win card). */
  readonly met: readonly string[]
}

export const EMPTY_PROGRESS: CardProgress = { rotation: EMPTY_ROTATION, met: [] }

/** Adds a person to this game's list, once. */
export const addMet = (met: readonly string[], id: string): readonly string[] => (met.includes(id) ? met : [...met, id])

/** Up to MAX_PEOPLE distinct id-like strings, or none for any other shape. */
function idList(v: unknown): string[] {
  const list = listOf(v, MAX_PEOPLE)
  if (!list) return []
  return [...new Set(list.filter((id): id is string => typeof id === 'string' && id.length <= 40))]
}

/** Saved progress, falling back to empty parts for any other shape. */
export function parseProgress(v: unknown): CardProgress {
  if (!isRecord(v)) return EMPTY_PROGRESS
  const rotation = field(v, 'rotation')
  return { rotation: { shown: isRecord(rotation) ? idList(field(rotation, 'shown')) : [] }, met: idList(field(v, 'met')) }
}
