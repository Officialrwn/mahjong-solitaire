import { describe, expect, it } from 'vitest'
import { createGame, type GameState } from '../core/game.ts'
import type { Position } from '../core/layouts.ts'
import type { Face } from '../core/tiles.ts'
import { gameReducer, initUi, TOASTS, type GameAction, type UiState } from './gameReducer.ts'

const row = (n: number): Position[] => Array.from({ length: n }, (_, i) => ({ x: i * 4, y: 0, layer: 0 }))
const board = (faces: Face[]): GameState => createGame('easy', row(faces.length), faces)
const stack: Position[] = [{ x: 0, y: 0, layer: 0 }, { x: 0, y: 0, layer: 1 }, { x: 8, y: 0, layer: 0 }]
const run = (ui: UiState, ...actions: GameAction[]) => actions.reduce(gameReducer, ui)

describe('gameReducer', () => {
  it('raises a matched event with both ids, and a new seq', () => {
    const ui = run(initUi(board(['d1', 'd1'])), { type: 'tap', id: 0 }, { type: 'tap', id: 1 })
    expect(ui.event).toEqual({ kind: 'matched', ids: [0, 1] })
    expect(ui.seq).toBe(1)
    expect(ui.game.tiles.every((t) => t.gone)).toBe(true)
  })

  it('raises blocked with the tapped id, and mismatch', () => {
    const blocked = run(initUi(createGame('easy', stack, ['d1', 'd2', 'd1'])), { type: 'tap', id: 0 })
    expect(blocked.event).toEqual({ kind: 'blocked', id: 0 })
    const mis = run(initUi(board(['d1', 'd2'])), { type: 'tap', id: 0 }, { type: 'tap', id: 1 })
    expect(mis.event).toEqual({ kind: 'mismatch' })
  })

  it('gives a new seq for the same event twice, so the toast and shake replay', () => {
    const ui = run(initUi(createGame('easy', stack, ['d1', 'd2', 'd1'])), { type: 'tap', id: 0 }, { type: 'tap', id: 0 })
    expect(ui.seq).toBe(2)
  })

  it('keeps the last event and seq when an action raises none', () => {
    const blocked = run(initUi(createGame('easy', stack, ['d1', 'd2', 'd1'])), { type: 'tap', id: 0 })
    const selected = gameReducer(blocked, { type: 'tap', id: 2 })
    expect(selected.game.selected).toBe(2)
    expect(selected.event).toBe(blocked.event)
    expect(selected.seq).toBe(blocked.seq)
  })

  it('returns the same state for a repeated hint, then clears it', () => {
    const shown = run(initUi(board(['d1', 'd1'])), { type: 'hint' })
    expect(shown.game.hint).toEqual([0, 1])
    expect(gameReducer(shown, { type: 'hint' })).toBe(shown)
    const cleared = gameReducer(shown, { type: 'clearHint' })
    expect(cleared.game.hint).toEqual([])
    expect(cleared.game.hintsUsed).toBe(1)
  })

  it('raises noHint when stuck and undoEmpty on a fresh game', () => {
    const stuck = createGame('easy', [...stack, { x: 8, y: 0, layer: 1 }], ['d1', 'd2', 'd2', 'd1'])
    expect(run(initUi(stuck), { type: 'hint' }).event).toEqual({ kind: 'noHint' })
    expect(run(initUi(board(['d1', 'd1'])), { type: 'undo' }).event).toEqual({ kind: 'undoEmpty' })
  })

  it('undoes a match and shuffles with the given seed, keeping the tile count', () => {
    const matched = run(initUi(board(['d1', 'd1', 'b2', 'b2'])), { type: 'tap', id: 0 }, { type: 'tap', id: 1 })
    const undone = gameReducer(matched, { type: 'undo' })
    expect(undone.game.tiles.filter((t) => t.gone)).toHaveLength(0)
    const a = gameReducer(undone, { type: 'shuffle', seed: 3 })
    expect(a.event).toEqual({ kind: 'shuffled' })
    expect(a.game.tiles.filter((t) => !t.gone)).toHaveLength(4)
    expect(gameReducer(undone, { type: 'shuffle', seed: 3 }).game).toEqual(a.game)
  })

  it('has a toast string for every event but the match', () => {
    expect(Object.keys(TOASTS).sort()).toEqual(['blocked', 'mismatch', 'noHint', 'shuffled', 'undoEmpty'])
  })
})
