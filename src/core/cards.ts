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
  /** The game `met` belongs to (gameKey), so a saved list never shows on another game's win card. */
  readonly game: string
  /** Ids shown in that game, in order, without repeats (for the win card). */
  readonly met: readonly string[]
  /** The match number of that game's last card (0 for none), so an undo and a rematch bring no second card. */
  readonly lastCard: number
}

export const EMPTY_PROGRESS: CardProgress = { rotation: EMPTY_ROTATION, game: '', met: [], lastCard: 0 }

/** A short fingerprint of a deal (FNV-1a of its layout and first faces). */
export function gameKey(layout: string, faces: readonly string[]): string {
  let h = 0x811c9dc5
  for (const ch of `${layout}:${faces.join(',')}`) h = Math.imul(h ^ (ch.codePointAt(0) ?? 0), 0x01000193) >>> 0
  return `${layout}-${h.toString(36)}`
}

/** This game's people: the saved list when it belongs to this deal, else none. */
export const metFor = (progress: CardProgress, game: string): readonly string[] => (progress.game === game ? progress.met : [])

/** Adds a person to this game's list, once. */
export const addMet = (met: readonly string[], id: string): readonly string[] => (met.includes(id) ? met : [...met, id])

/**
 * After a match: whether it brings a card, who, and the progress after it (rotation moved on, the
 * person added to this game's list). Null for no card, also for a match number that already brought
 * one in this game. `game` is this deal's gameKey.
 */
export function cardOnMatch(
  progress: CardProgress, game: string, ids: readonly string[], matchNumber: number, pairsLeft: number, rng: Rng,
): { id: string; progress: CardProgress } | null {
  if (!isCardMatch(matchNumber, pairsLeft) || matchNumber <= (progress.game === game ? progress.lastCard : 0)) return null
  const next = nextPerson(progress.rotation, ids, rng)
  if (!next) return null
  return { id: next.id, progress: { rotation: next.rotation, game, met: addMet(metFor(progress, game), next.id), lastCard: matchNumber } }
}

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
  const game = field(v, 'game')
  const lastCard = field(v, 'lastCard')
  return {
    rotation: { shown: isRecord(rotation) ? idList(field(rotation, 'shown')) : [] },
    game: typeof game === 'string' && game.length <= 64 ? game : '',
    met: idList(field(v, 'met')),
    lastCard: Number.isSafeInteger(lastCard) && typeof lastCard === 'number' && lastCard >= 0 ? lastCard : 0,
  }
}
