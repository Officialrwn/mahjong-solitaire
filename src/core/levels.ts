import { newGame, type GameState } from './game.ts'
import { isCount } from './json.ts'
import type { LayoutId } from './layouts.ts'
import { LEVEL_TABLE } from './levelTable.ts'
import { seededRng } from './rng.ts'

/** Levels per chapter; a chapter is played on one board. */
export const CHAPTER = 10
/** The levels with a deal of their own; the ones after them take turns with the rest of the table. */
export const LEVELS = 50
/** Far more levels than anyone plays: it bounds what a damaged save can ask for. */
export const LAST_LEVEL = 999

export interface LevelDeal {
  readonly layout: LayoutId
  readonly seed: number
}

export const isLevel = (v: unknown): v is number => isCount(v) && v >= 1 && v <= LAST_LEVEL

/** The level's fixed deal. Past the table's end its levels after 50 start over. */
export function levelDeal(level: number): LevelDeal {
  const row = level <= LEVELS ? level - 1 : LEVELS + ((level - LEVELS - 1) % (LEVEL_TABLE.length - LEVELS))
  const entry = LEVEL_TABLE[row]
  if (!entry) throw new Error(`No level ${level}`)
  return { layout: entry[0], seed: entry[1] }
}

export function levelGame(level: number): GameState {
  const { layout, seed } = levelDeal(level)
  return newGame(layout, seededRng(seed), level)
}

/** Every fifth level is marked Hard. */
export const isHard = (level: number): boolean => level % 5 === 0

export interface Chapter {
  readonly from: number
  readonly to: number
  readonly layout: LayoutId
}

/** The chapter a level is in. */
export function chapterOf(level: number): Chapter {
  const from = level - ((level - 1) % CHAPTER)
  return { from, to: from + CHAPTER - 1, layout: levelDeal(from).layout }
}
