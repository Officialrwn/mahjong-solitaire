import { describe, expect, it } from 'vitest'
import { createGame, liveTiles, status } from '../core/game.ts'
import { readClock } from './clock.ts'
import { gameReducer, initUi, type GameAction, type UiState } from './gameReducer.ts'
import { TEST_BOARDS } from './testBoards.ts'

const run = (ui: UiState, ...actions: GameAction[]) => actions.reduce(gameReducer, ui)
const freePairIds = [8, 9] as const
const matchFree = (ui: UiState, ids: readonly [number, number], now = 0) =>
  run(ui, { type: 'tap', id: ids[0], now }, { type: 'tap', id: ids[1], now })

describe('stuck sheet', () => {
  it('opens with Shuffle when a match leaves no free pair and a shuffle can help', () => {
    const ui = matchFree(initUi(TEST_BOARDS.stuck(), 0), freePairIds)
    expect(status(ui.game)).toBe('stuck')
    expect(ui.stuck).toBe('shuffle')
    expect(ui.event?.kind).toBe('matched')
  })

  it('opens without Shuffle when no shuffle can help, and Undo closes it', () => {
    const ui = matchFree(initUi(TEST_BOARDS.noShuffle(), 0), [2, 3])
    expect(ui.stuck).toBe('noShuffle')
    const undone = gameReducer(ui, { type: 'undo', now: 0 })
    expect(undone.stuck).toBeNull()
    expect(liveTiles(undone.game)).toHaveLength(4)
  })

  it('closes after a successful shuffle', () => {
    const stuck = matchFree(initUi(TEST_BOARDS.stuck(), 0), freePairIds)
    expect(gameReducer(stuck, { type: 'shuffle', seed: 4 }).stuck).toBeNull()
  })

  it('a Shuffle the core refuses on a board with a free pair raises a toast, not the sheet', () => {
    const start = initUi(TEST_BOARDS.noShuffle(), 0)
    expect(status(start.game)).toBe('playing')
    const pressed = gameReducer(start, { type: 'shuffle', seed: 4 })
    expect(pressed.stuck).toBeNull()
    expect(pressed.game).toBe(start.game)
    expect(pressed.toast).toEqual({ key: 'cantShuffle', seq: 1 })
  })

  it('a Shuffle the core refuses on a stuck board shows the noShuffle sheet', () => {
    const ui = matchFree(initUi(TEST_BOARDS.noShuffle(), 0), [2, 3])
    expect(status(ui.game)).toBe('stuck')
    const pressed = gameReducer({ ...ui, stuck: 'shuffle' }, { type: 'shuffle', seed: 4 })
    expect(pressed.stuck).toBe('noShuffle')
  })

  it('undoing a shuffle back onto a stuck board brings the sheet back', () => {
    const stuck = matchFree(initUi(TEST_BOARDS.stuck(), 0), freePairIds)
    const shuffled = gameReducer(stuck, { type: 'shuffle', seed: 4 })
    expect(shuffled.stuck).toBeNull()
    const undone = gameReducer(shuffled, { type: 'undo', now: 0 })
    expect(status(undone.game)).toBe('stuck')
    expect(undone.stuck).toBe('shuffle')
  })

  it('stays closed while pairs remain', () => {
    const board = createGame('easy2', [0, 4, 8, 12].map((x) => ({ x, y: 0, layer: 0 })), ['d1', 'd1', 'b2', 'b2'])
    expect(matchFree(initUi(board, 0), [0, 1]).stuck).toBeNull()
  })
})

describe('new game and restart', () => {
  it('restart restores the same deal, clears counters, the stuck sheet and leaving pairs, and keeps seq rising', () => {
    const stuck = matchFree(initUi(TEST_BOARDS.stuck(), 0), freePairIds)
    const again = gameReducer(stuck, { type: 'restart', now: 50 })
    expect(again.game.tiles.map((t) => t.face)).toEqual(TEST_BOARDS.stuck().tiles.map((t) => t.face))
    expect(liveTiles(again.game)).toHaveLength(10)
    expect(again.game.history).toEqual([])
    expect(again.stuck).toBeNull()
    expect(again.leaving).toEqual([])
    expect(again.seq).toBe(stuck.seq)
    expect(again.toast).toBeNull()
    expect(readClock(again.clock, 1050)).toBe(1000)
  })

  it('new game deals the chosen layout from the seed', () => {
    const start = initUi(TEST_BOARDS.stuck(), 0)
    const a = gameReducer(start, { type: 'newGame', layout: 'medium2', seed: 9, now: 0 })
    expect(a.game.layout).toBe('medium2')
    expect(a.game.tiles).toHaveLength(72)
    expect(gameReducer(start, { type: 'newGame', layout: 'medium2', seed: 9, now: 0 }).game).toEqual(a.game)
  })
})

describe('clock', () => {
  it('stops when the board is cleared and resumes after an undo', () => {
    const board = createGame('easy2', [0, 4].map((x) => ({ x, y: 0, layer: 0 })), ['d1', 'd1'])
    const won = matchFree(initUi(board, 1000), [0, 1], 6000)
    expect(status(won.game)).toBe('won')
    expect(won.clock.since).toBeNull()
    expect(readClock(won.clock, 99_000)).toBe(5000)
    const back = gameReducer(won, { type: 'undo', now: 10_000 })
    expect(readClock(back.clock, 11_000)).toBe(6000)
  })

  it('pauses while paused (a sheet open or the page hidden) and resumes after', () => {
    const start = initUi(TEST_BOARDS.stuck(), 0)
    const paused = gameReducer(start, { type: 'pause', paused: true, now: 3000 })
    expect(paused.clock.since).toBeNull()
    expect(readClock(paused.clock, 60_000)).toBe(3000)
    const back = gameReducer(paused, { type: 'pause', paused: false, now: 60_000 })
    expect(readClock(back.clock, 61_000)).toBe(4000)
    expect(gameReducer(back, { type: 'pause', paused: false, now: 62_000 })).toBe(back)
  })

  it('a restart or new game while paused starts at 0:00 and stays paused until resumed', () => {
    const paused = gameReducer(initUi(TEST_BOARDS.stuck(), 0), { type: 'pause', paused: true, now: 3000 })
    const again = gameReducer(paused, { type: 'restart', now: 5000 })
    expect(readClock(again.clock, 9000)).toBe(0)
    const fresh = gameReducer(paused, { type: 'newGame', layout: 'easy2', seed: 1, now: 5000 })
    expect(readClock(fresh.clock, 9000)).toBe(0)
    expect(readClock(gameReducer(fresh, { type: 'pause', paused: false, now: 9000 }).clock, 10_000)).toBe(1000)
  })

  it('an undo while paused does not restart the clock', () => {
    const stuck = matchFree(initUi(TEST_BOARDS.noShuffle(), 0), [2, 3], 1000)
    const paused = gameReducer(stuck, { type: 'pause', paused: true, now: 2000 })
    const undone = gameReducer(paused, { type: 'undo', now: 5000 })
    expect(readClock(undone.clock, 9000)).toBe(2000)
  })
})
