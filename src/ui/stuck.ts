import { shuffle, type GameState } from '../core/game.ts'
import { seededRng } from '../core/rng.ts'

/** Which No moves left sheet to show: with Shuffle, or (when no shuffle can help) with Undo and Restart. */
export type StuckSheet = 'shuffle' | 'noShuffle'

const PROBE_SEED = 1

/** Asks the core whether the board left can be re-dealt winnably (a fixed seed keeps this pure). */
export const stuckSheetFor = (game: GameState): StuckSheet =>
  shuffle(game, seededRng(PROBE_SEED)).result === 'shuffled' ? 'shuffle' : 'noShuffle'
