import type { GameState } from './game.ts'
import { field, isRecord } from './json.ts'
import { CHAPTER, isLevel, LAST_LEVEL, LEVELS } from './levels.ts'

export const MAX_STARS = 3
/** Hints that still earn the third star. */
export const FREE_HINTS = 3

/** What a win earns: one star each. Undo is free. */
export interface Stars {
  readonly noShuffle: boolean
  readonly fewHints: boolean
  /** The stars in all, the one for the cleared board included. */
  readonly count: number
}

export function starsFor({ shufflesUsed, hintsUsed }: Pick<GameState, 'shufflesUsed' | 'hintsUsed'>): Stars {
  const noShuffle = shufflesUsed === 0
  const fewHints = hintsUsed <= FREE_HINTS
  return { noShuffle, fewHints, count: 1 + Number(noShuffle) + Number(fewHints) }
}

/** The best stars (1 to 3) of each finished level. */
export type Progress = ReadonlyMap<number, number>

export const NO_PROGRESS: Progress = new Map()

const isStars = (v: unknown): v is number => v === 1 || v === 2 || v === MAX_STARS

/** Both, with the best stars of each level; the first one itself when the other adds nothing. */
export function mergeBest(a: Progress, b: Progress): Progress {
  const better = [...b].filter(([level, stars]) => stars > (a.get(level) ?? 0))
  return better.length === 0 ? a : new Map([...a, ...better])
}

/** The highest finished level, 0 for none. */
export const highestWon = (progress: Progress): number => Math.max(0, ...progress.keys())

/** The level to play next: every level up to it can be played, the ones after it are locked. */
export const currentLevel = (progress: Progress): number => Math.min(highestWon(progress) + 1, LAST_LEVEL)

/** The levels on the map: the 50, and after them always the current chapter to its end. */
export const levelsShown = (progress: Progress): number => Math.max(LEVELS, Math.ceil(currentLevel(progress) / CHAPTER) * CHAPTER)

export const starsSoFar = (progress: Progress): number => [...progress.values()].reduce((sum, n) => sum + n, 0)

/** How far the player is on the current board: the levels finished of its ten. */
export const chapterDone = (progress: Progress): number => {
  const won = highestWon(progress)
  return won === 0 ? 0 : ((won - 1) % CHAPTER) + 1
}

/** As saved: `{ "1": 3, "2": 2 }`. */
export const progressToJson = (progress: Progress): Record<string, number> => Object.fromEntries(progress)

/** Saved progress; an entry that is not a level with 1 to 3 stars is left out, the others stay. */
export function parseLevels(v: unknown): Progress {
  if (!isRecord(v)) return NO_PROGRESS
  return new Map(
    Object.keys(v).flatMap((key): [number, number][] => {
      const level = /^[1-9]\d{0,2}$/.test(key) ? Number(key) : 0
      const stars = field(v, key)
      return isLevel(level) && isStars(stars) ? [[level, stars]] : []
    }),
  )
}
