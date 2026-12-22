import { describe, expect, it } from 'vitest'
import { createGame, type GameState } from '../core/game.ts'
import type { Position } from '../core/layouts.ts'
import type { Face } from '../core/tiles.ts'
import { gameReducer, initUi, TOASTS, type GameAction, type UiState } from './gameReducer.ts'

const row = (n: number): Position[] => Array.from({ length: n }, (_, i) => ({ x: i * 4, y: 0, layer: 0 }))
const board = (faces: Face[]): GameState => createGame('easy2', row(faces.length), faces)
const stack: Position[] = [{ x: 0, y: 0, layer: 0 }, { x: 0, y: 0, layer: 1 }, { x: 8, y: 0, layer: 0 }]
const run = (ui: UiState, ...actions: GameAction[]) => actions.reduce(gameReducer, ui)

describe('gameReducer', () => {
  it('raises a matched event with both ids, and a new seq', () => {
    const ui = run(initUi(board(['d1', 'd1']), 0), { type: 'tap', id: 0, now: 0 }, { type: 'tap', id: 1, now: 0 })
    expect(ui.event).toEqual({ kind: 'matched', ids: [0, 1] })
    expect(ui.seq).toBe(1)
    expect(ui.game.tiles.every((t) => t.gone)).toBe(true)
  })

  it('raises blocked with the tapped id, and mismatch', () => {
    const blocked = run(initUi(createGame('easy2', stack, ['d1', 'd2', 'd1']), 0), { type: 'tap', id: 0, now: 0 })
    expect(blocked.event).toEqual({ kind: 'blocked', id: 0 })
    const mis = run(initUi(board(['d1', 'd2']), 0), { type: 'tap', id: 0, now: 0 }, { type: 'tap', id: 1, now: 0 })
    expect(mis.event).toEqual({ kind: 'mismatch' })
  })

  it('gives a new seq for the same event twice, so the toast and shake replay', () => {
    const ui = run(
      initUi(createGame('easy2', stack, ['d1', 'd2', 'd1']), 0),
      { type: 'tap', id: 0, now: 0 },
      { type: 'tap', id: 0, now: 0 },
    )
    expect(ui.seq).toBe(2)
  })

  it('keeps the last event and seq when an action raises none', () => {
    const blocked = run(initUi(createGame('easy2', stack, ['d1', 'd2', 'd1']), 0), { type: 'tap', id: 0, now: 0 })
    const selected = gameReducer(blocked, { type: 'tap', id: 2, now: 0 })
    expect(selected.game.selected).toBe(2)
    expect(selected.event).toBe(blocked.event)
    expect(selected.seq).toBe(blocked.seq)
  })

  it('keeps the game for a repeated hint but bumps hintSeq so the ring restarts, then clears it', () => {
    const shown = run(initUi(board(['d1', 'd1']), 0), { type: 'hint' })
    expect(shown.game.hint).toEqual([0, 1])
    const again = gameReducer(shown, { type: 'hint' })
    expect(again.game).toBe(shown.game)
    expect(again.hintSeq).toBe(shown.hintSeq + 1)
    const cleared = gameReducer(shown, { type: 'clearHint' })
    expect(cleared.game.hint).toEqual([])
    expect(cleared.game.hintsUsed).toBe(1)
  })

  it('opens the stuck sheet when Hint finds no pair, and raises undoEmpty on a fresh game', () => {
    const stuck = createGame('easy2', [...stack, { x: 8, y: 0, layer: 1 }], ['d1', 'd2', 'd2', 'd1'])
    const hinted = run(initUi(stuck, 0), { type: 'hint' })
    expect(hinted.stuck).toBe('shuffle')
    expect(hinted.event).toBeNull()
    expect(run(initUi(board(['d1', 'd1']), 0), { type: 'undo', now: 0 }).event).toEqual({ kind: 'undoEmpty' })
  })

  it('undoes a match and shuffles with the given seed, keeping the tile count', () => {
    const matched = run(initUi(board(['d1', 'd1', 'b2', 'b2']), 0), { type: 'tap', id: 0, now: 0 }, { type: 'tap', id: 1, now: 0 })
    const undone = gameReducer(matched, { type: 'undo', now: 0 })
    expect(undone.game.tiles.filter((t) => t.gone)).toHaveLength(0)
    const a = gameReducer(undone, { type: 'shuffle', seed: 3 })
    expect(a.event).toEqual({ kind: 'shuffled' })
    expect(a.game.tiles.filter((t) => !t.gone)).toHaveLength(4)
    expect(gameReducer(undone, { type: 'shuffle', seed: 3 }).game).toEqual(a.game)
  })

  it('keeps a toast for its full time when a later event raises none', () => {
    const blocked = run(initUi(createGame('easy2', [...stack, { x: 16, y: 0, layer: 0 }], ['d1', 'd2', 'd1', 'd2']), 0), {
      type: 'tap',
      id: 0,
      now: 0,
    })
    expect(blocked.toast).toEqual({ key: 'blocked', seq: 1 })
    const matched = run(blocked, { type: 'tap', id: 1, now: 0 }, { type: 'tap', id: 3, now: 0 })
    expect(matched.event?.kind).toBe('matched')
    expect(matched.toast).toEqual(blocked.toast)
    expect(gameReducer(matched, { type: 'shuffle', seed: 1 }).toast?.key).toBe('shuffled')
  })

  it('keeps every matched pair leaving until its own leftDone, whatever comes next', () => {
    const start = initUi(createGame('easy2', [...stack, { x: 16, y: 0, layer: 0 }, { x: 24, y: 0, layer: 0 }], ['d1', 'd2', 'd2', 'b1', 'b1']), 0)
    const a = run(start, { type: 'tap', id: 1, now: 0 }, { type: 'tap', id: 2, now: 0 })
    const ab = run(a, { type: 'tap', id: 3, now: 0 }, { type: 'tap', id: 4, now: 0 })
    expect(ab.leaving).toEqual([
      { ids: [1, 2], seq: a.seq },
      { ids: [3, 4], seq: ab.seq },
    ])
    const toast = run(ab, { type: 'undo', now: 0 }, { type: 'undo', now: 0 }, { type: 'undo', now: 0 })
    expect(toast.event?.kind).toBe('undoEmpty')
    expect(toast.leaving).toEqual(ab.leaving)
    expect(gameReducer(ab, { type: 'leftDone', seq: a.seq }).leaving).toEqual([{ ids: [3, 4], seq: ab.seq }])
  })

  it('has a toast string for every event but the match', () => {
    expect(Object.keys(TOASTS).sort()).toEqual(['blocked', 'cantShuffle', 'mismatch', 'noHint', 'shuffled', 'undoEmpty'])
  })
})
