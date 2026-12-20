import { shuffle, type GameState } from '../core/game.ts'
import { seededRng } from '../core/rng.ts'

/** Which No moves left sheet to show: with Shuffle, or (when no shuffle can help) with Undo and Restart. */
export type StuckSheet = 'shuffle' | 'noShuffle'

const PROBE_SEEDS = [1, 2, 3] as const

/**
 * Asks the core whether the board left can be re-dealt winnably. A few fixed seeds keep this pure and
 * bounded; noShuffle means none of them found a deal, not a proof that none exists.
 */
export const stuckSheetFor = (game: GameState): StuckSheet =>
  PROBE_SEEDS.some((seed) => shuffle(game, seededRng(seed)).result === 'shuffled') ? 'shuffle' : 'noShuffle'
