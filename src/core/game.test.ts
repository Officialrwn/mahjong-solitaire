import { describe, expect, it } from 'vitest'
import { clearHint, createGame, hint, newGame, pairsLeft, restart, shuffle, status, tap, undo, type GameState } from './game.ts'
import { dealPairs } from './deal.ts'
import { LAYOUTS, type Position } from './layouts.ts'
import { pickPairs, type Face } from './tiles.ts'
import { seededRng } from './rng.ts'
import { replay } from './testHelpers.ts'

const row = (n: number): Position[] => Array.from({ length: n }, (_, i) => ({ x: i * 4, y: 0, layer: 0 }))
const board = (faces: Face[]) => createGame('easy2', row(faces.length), faces)
const stacks = (pairs: [Face, Face][]) =>
  createGame(
    'easy2',
    pairs.flatMap((_, i) => [{ x: i * 4, y: 0, layer: 0 }, { x: i * 4, y: 0, layer: 1 }]),
    pairs.flat(),
  )

function dealt(seed: number) {
  const rng = seededRng(seed)
  const deal = dealPairs(LAYOUTS.easy2, pickPairs(18, rng), rng)
  if (!deal) throw new Error('no deal')
  return { game: createGame('easy2', LAYOUTS.easy2, deal.faces), order: deal.order }
}

const play = (s: GameState, ...ids: number[]) => ids.reduce((acc, id) => tap(acc, id).state, s)
const visible = (s: GameState) => ({ tiles: s.tiles, history: s.history, selected: s.selected, hint: s.hint })

describe('tap', () => {
  it('selects, deselects, switches on mismatch and matches', () => {
    const g = board(['d1', 'd1', 'b2', 'b2'])
    const sel = tap(g, 0)
    expect(sel.result).toBe('selected')
    expect(sel.state.selected).toBe(0)
    expect(tap(sel.state, 0)).toMatchObject({ result: 'deselected', state: { selected: null } })
    const mis = tap(sel.state, 2)
    expect(mis).toMatchObject({ result: 'mismatch', state: { selected: 2 } })
    const hit = tap(mis.state, 3)
    expect(hit.result).toBe('matched')
    expect(hit.state.selected).toBeNull()
    expect(hit.state.tiles.filter((t) => t.gone).map((t) => t.id)).toEqual([2, 3])
  })

  it('matches any two flowers and any two seasons, not a flower with a season', () => {
    const g = board(['f1', 's2', 'f3', 's4'])
    expect(tap(tap(g, 0).state, 1).result).toBe('mismatch')
    expect(tap(tap(g, 0).state, 2).result).toBe('matched')
    expect(tap(tap(g, 1).state, 3).result).toBe('matched')
  })

  it('reports blocked for a covered tile and ignores removed or unknown ids', () => {
    const g = stacks([['d1', 'd1']])
    expect(tap(g, 0)).toEqual({ state: g, result: 'blocked' })
    expect(tap(g, 9).result).toBe('ignored')
    const cleared = play(board(['d1', 'd1', 'b2', 'b2']), 0, 1)
    expect(tap(cleared, 0).result).toBe('ignored')
  })

  it('treats a selected tile that is gone as no selection', () => {
    const stale = { ...play(board(['d1', 'd1', 'd1', 'd1']), 0, 1), selected: 0 }
    const out = tap(stale, 2)
    expect(out.result).toBe('selected')
    expect(out.state.selected).toBe(2)
    expect(out.state.tiles.filter((t) => t.gone).map((t) => t.id)).toEqual([0, 1])
  })

  it('clears a shown hint', () => {
    const h = hint(board(['d1', 'd1'])).state
    expect(h.hint).toEqual([0, 1])
    expect(tap(h, 0).state.hint).toEqual([])
  })
})

describe('hint', () => {
  it('shows a free matching pair and counts it', () => {
    const out = hint(tap(board(['b2', 'd1', 'd1']), 0).state)
    expect(out).toMatchObject({ result: 'hint', state: { hint: [1, 2], selected: null, hintsUsed: 1 } })
  })

  it('does not count a second press while the same pair is still showing', () => {
    const once = hint(board(['d1', 'd1'])).state
    expect(hint(once)).toEqual({ state: once, result: 'hint' })
  })

  it('counts again once the shown hint has been cleared', () => {
    const once = hint(board(['d1', 'd1'])).state
    const cleared = clearHint(once)
    expect(cleared.hint).toEqual([])
    expect(hint(cleared).state).toMatchObject({ hint: [0, 1], hintsUsed: 2 })
  })

  it('reports noPairs when stuck, without counting', () => {
    const g = stacks([['d5', 'b3'], ['b3', 'd5']])
    expect(hint(g)).toEqual({ state: g, result: 'noPairs' })
  })
})

describe('status', () => {
  it('is stuck on a hand-built position with no free pair', () => {
    const g = stacks([['d5', 'b3'], ['b3', 'd5']])
    expect(status(g)).toBe('stuck')
    expect(pairsLeft(g)).toBe(0)
  })

  it('is playing with a free pair and won when cleared', () => {
    const g = board(['d1', 'd1'])
    expect(status(g)).toBe('playing')
    expect(status(play(g, 0, 1))).toBe('won')
  })
})

describe('shuffle', () => {
  it('unsticks a stuck board that can be re-dealt', () => {
    const out = shuffle(stacks([['d5', 'b3'], ['b3', 'd5']]), seededRng(4))
    expect(out.result).toBe('shuffled')
    expect(status(out.state)).toBe('playing')
  })

  it('cannot shuffle a lone stack or fewer than two tiles', () => {
    const lone = stacks([['d1', 'd1']])
    expect(shuffle(lone, seededRng(1))).toEqual({ state: lone, result: 'cannotShuffle' })
    expect(shuffle(play(board(['d1', 'd1']), 0, 1), seededRng(1)).result).toBe('cannotShuffle')
  })

  it('cannot shuffle when a match group has an odd count', () => {
    const fresh = newGame('easy2', seededRng(3))
    const odd = { ...fresh, tiles: fresh.tiles.map((t) => (t.id === 0 ? { ...t, face: t.face === 'd1' ? 'b2' : 'd1' } as const : t)) }
    expect(shuffle(odd, seededRng(1))).toEqual({ state: odd, result: 'cannotShuffle' })
  })
})

describe('undo', () => {
  it('restores the exact previous state after matches', () => {
    const { game, order } = dealt(7)
    const states = [game]
    for (const pair of order.slice(0, 4)) states.push(replay(states.at(-1) ?? game, [pair]))
    let s = states[4] ?? game
    for (let i = 3; i >= 0; i--) {
      const out = undo(s)
      expect(out.result).toBe('undone')
      s = out.state
      expect(visible(s)).toEqual(visible(states[i] ?? game))
    }
    expect(s.undosUsed).toBe(4)
  })

  it('restores the exact previous state after a shuffle', () => {
    const { game, order } = dealt(8)
    const before = tap(replay(game, order.slice(0, 2)), order[2]?.[0] ?? -1).state
    const shuffled = shuffle(before, seededRng(99)).state
    expect(shuffled.tiles).not.toEqual(before.tiles)
    const back = undo(shuffled).state
    expect(back.tiles).toEqual(before.tiles)
    expect(back.history).toEqual(before.history)
    expect(back.undosUsed).toBe(1)
  })

  it('takes back back-to-back shuffles in one step, so history stays small', () => {
    const { game, order } = dealt(8)
    const before = replay(game, order.slice(0, 2))
    let s = before
    for (let i = 0; i < 50; i++) s = shuffle(s, seededRng(100 + i)).state
    expect(s.history).toHaveLength(before.history.length + 1)
    const back = undo(s).state
    expect(back.tiles).toEqual(before.tiles)
    expect(back.history).toEqual(before.history)
  })

  it('reports nothingToUndo on a fresh game', () => {
    const g = board(['d1', 'd1'])
    expect(undo(g)).toEqual({ state: g, result: 'nothingToUndo' })
  })
})

describe('restart and new game', () => {
  it('restart restores the first deal with counters cleared', () => {
    const { game, order } = dealt(9)
    let s = replay(game, order.slice(0, 3))
    s = hint(s).state
    s = shuffle(s, seededRng(5)).state
    s = undo(s).state
    s = shuffle(s, seededRng(6)).state
    expect(restart(s)).toEqual(game)
  })

  it('newGame is reproducible from the seed and survives a JSON round trip', () => {
    const g = newGame('hard2', seededRng(42))
    expect(g.tiles).toHaveLength(144)
    expect(newGame('hard2', seededRng(42))).toEqual(g)
    const shown = hint(g).state
    const played = hint(play(shown, ...shown.hint)).state
    expect(played.history).toHaveLength(1)
    expect(JSON.parse(JSON.stringify(played))).toEqual(played)
  })
})
