import { createGame, type GameState } from '../core/game.ts'
import type { Position } from '../core/layouts.ts'
import type { Face } from '../core/tiles.ts'

const stack = (x: number, y: number, height: number): Position[] =>
  Array.from({ length: height }, (_, layer) => ({ x, y, layer }))
const freePair: Position[] = [{ x: 2, y: 4, layer: 0 }, { x: 10, y: 4, layer: 0 }]

/**
 * Test hooks (`?board=`): small boards with one free pair whose match leaves no free pair.
 * `stuck` can then be shuffled. `noShuffle` (a three-high stack next to one tile) can never be
 * shuffled, before or after the match: any re-deal is left with one free tile.
 */
export const TEST_BOARDS = {
  stuck: (): GameState =>
    createGame(
      'easy2',
      [...stack(0, 0, 2), ...stack(4, 0, 2), ...stack(8, 0, 2), ...stack(12, 0, 2), ...freePair],
      ['d5', 'd5', 'b3', 'b3', 'c7', 'c7', 'wE', 'wE', 'rG', 'rG'] satisfies Face[],
    ),
  noShuffle: (): GameState =>
    createGame('easy2', [...stack(0, 0, 3), ...stack(4, 0, 1)], ['c2', 'c2', 'b4', 'b4'] satisfies Face[]),
} as const

export type TestBoard = keyof typeof TEST_BOARDS
export const isTestBoard = (v: string | null): v is TestBoard => v !== null && Object.hasOwn(TEST_BOARDS, v)
