import { describe, expect, it } from 'vitest'
import { createGame, tap, type GameState } from '../core/game.ts'
import { stuckSheetFor } from './stuck.ts'
import { TEST_BOARDS } from './testBoards.ts'

describe('stuckSheetFor', () => {
  it('offers Shuffle when a re-deal can help', () => {
    const board = tap(tap(TEST_BOARDS.stuck(), 8).state, 9).state
    expect(stuckSheetFor(board)).toBe('shuffle')
  })

  it('says noShuffle when no seed can re-deal the board', () => {
    const board = tap(tap(TEST_BOARDS.noShuffle(), 2).state, 3).state
    expect(stuckSheetFor(board)).toBe('noShuffle')
    expect(stuckSheetFor(createGame('easy2', [{ x: 0, y: 0, layer: 0 }, { x: 0, y: 0, layer: 1 }], ['d1', 'd1']))).toBe('noShuffle')
  })

  it('tries further seeds when the first deal fails', () => {
    const board = tap(tap(TEST_BOARDS.stuck(), 8).state, 9).state
    let calls = 0
    const failFirst = (state: GameState) => ({ state, result: calls++ === 0 ? ('cannotShuffle' as const) : ('shuffled' as const) })
    expect(stuckSheetFor(board, failFirst)).toBe('shuffle')
    expect(calls).toBe(2)
  })
})
