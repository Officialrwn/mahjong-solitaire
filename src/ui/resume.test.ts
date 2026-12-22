import { describe, expect, it } from 'vitest'
import { newGame, tap } from '../core/game.ts'
import { seededRng } from '../core/rng.ts'
import { replay } from '../core/testHelpers.ts'
import { loadGame, memoryStore, saveGame } from '../storage.ts'
import { readClock } from './clock.ts'
import { gameReducer, initUi, resumeUi, type GameAction, type UiState } from './gameReducer.ts'
import { TEST_BOARDS } from './testBoards.ts'
import { sameProgress, writesOnHide } from './useSave.ts'

const run = (ui: UiState, ...actions: GameAction[]) => actions.reduce(gameReducer, ui)
const MIN = 60_000

describe('resume', () => {
  it('saves play time with the clock stopped, and never counts the time the game was closed', () => {
    const store = memoryStore()
    const started = initUi(newGame('easy2', seededRng(2)), 0)
    const played = run(started, { type: 'pause', paused: false, now: 3 * MIN })
    saveGame(store, { game: played.game, elapsedMs: readClock(played.clock, 3 * MIN) })
    const saved = loadGame(store)
    if (!saved) throw new Error('not saved')
    const back = resumeUi(saved.game, saved.elapsedMs)
    expect(back.clock).toEqual({ base: 3 * MIN, since: null })
    const reopened = 600 * MIN
    expect(readClock(back.clock, reopened)).toBe(3 * MIN)
    const playing = run(back, { type: 'pause', paused: false, now: reopened })
    expect(readClock(playing.clock, reopened + MIN)).toBe(4 * MIN)
  })

  it('comes back with no selection, hint, toast or stuck sheet on a playable board', () => {
    const g = tap(newGame('easy2', seededRng(2)), 0).state
    const back = resumeUi({ ...g, selected: null }, 0)
    expect(back).toMatchObject({ event: null, toast: null, stuck: null, leaving: [], paused: false })
    expect(back.game.selected).toBeNull()
  })

  it('shows the No moves left sheet again when the saved board is stuck', () => {
    const stuck = run(initUi(TEST_BOARDS.stuck(), 0), { type: 'tap', id: 8, now: 0 }, { type: 'tap', id: 9, now: 0 })
    expect(resumeUi(stuck.game, 0).stuck).toBe('shuffle')
    const none = run(initUi(TEST_BOARDS.noShuffle(), 0), { type: 'tap', id: 2, now: 0 }, { type: 'tap', id: 3, now: 0 })
    expect(resumeUi(none.game, 0).stuck).toBe('noShuffle')
  })

  it('runs the clock on from its saved time with play, and keeps a won game stopped', () => {
    const g = newGame('easy2', seededRng(6))
    const back = resumeUi(g, 5000)
    expect(readClock(run(back, { type: 'pause', paused: false, now: 9e9 }).clock, 9e9)).toBe(5000)
    const won = replay(g, solve(g))
    const stopped = run(resumeUi(won, 7000), { type: 'pause', paused: false, now: 1 }, { type: 'pause', paused: true, now: 50 })
    expect(readClock(stopped.clock, 1e9)).toBe(7000)
  })
})

describe('sameProgress', () => {
  it('ignores a selection or hint, but not a match, undo, counter or restart', () => {
    const g = newGame('easy2', seededRng(2))
    const ui = initUi(g, 0)
    expect(sameProgress(g, run(ui, { type: 'tap', id: 0, now: 0 }).game)).toBe(true)
    expect(sameProgress(g, run(ui, { type: 'clearHint' }).game)).toBe(true)
    expect(sameProgress(g, run(ui, { type: 'hint' }).game)).toBe(false)
    expect(sameProgress(g, run(ui, { type: 'restart', now: 0 }).game)).toBe(false)
    expect(sameProgress(g, run(ui, { type: 'shuffle', seed: 1 }).game)).toBe(false)
  })
})

describe('writesOnHide', () => {
  it('writes only over what this window last wrote, or over the save it found when dealing anew', () => {
    const mine = '{"v":1,"mine":true}'
    const theirs = '{"v":1,"theirs":true}'
    expect(writesOnHide(mine, mine)).toBe(true)
    expect(writesOnHide(theirs, mine)).toBe(false)
    expect(writesOnHide(null, mine)).toBe(false)
    expect(writesOnHide(null, null)).toBe(true)
    expect(writesOnHide(theirs, null)).toBe(false)
    expect(writesOnHide('{broken', '{broken')).toBe(true)
  })

  it('never writes for a window that has not written and did not deal anew (resumed, or a test address)', () => {
    expect(writesOnHide(null, undefined)).toBe(false)
    expect(writesOnHide('{"v":1}', undefined)).toBe(false)
  })
})

/** A clearing order for a dealt game, found by always matching the first free pair the core offers. */
function solve(g: ReturnType<typeof newGame>): [number, number][] {
  const order: [number, number][] = []
  let ui = initUi(g, 0)
  for (let i = 0; i < g.tiles.length / 2; i++) {
    ui = run(ui, { type: 'hint' })
    const [a, b] = ui.game.hint
    if (a === undefined || b === undefined) break
    order.push([a, b])
    ui = run(ui, { type: 'tap', id: a, now: 0 }, { type: 'tap', id: b, now: 0 })
  }
  return order
}
