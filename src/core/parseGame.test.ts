import { describe, expect, it } from 'vitest'
import { dealPairs } from './deal.ts'
import { createGame, hint, shuffle, tap, undo, type GameState } from './game.ts'
import { LAYOUTS } from './layouts.ts'
import { MAX_HISTORY, parseGameState } from './parseGame.ts'
import { seededRng } from './rng.ts'
import { replay } from './testHelpers.ts'
import { pickPairs } from './tiles.ts'

function dealt(seed: number) {
  const rng = seededRng(seed)
  const deal = dealPairs(LAYOUTS.easy2, pickPairs(18, rng), rng)
  if (!deal) throw new Error('no deal')
  return { game: createGame('easy2', LAYOUTS.easy2, deal.faces), order: deal.order }
}

/** A game mid-way: three matches, a shuffle, a match after it, an undo and a hint; a tile selected. */
function midGame(): GameState {
  const { game, order } = dealt(3)
  const played = replay(game, order.slice(0, 3))
  const shuffled = shuffle(played, seededRng(9)).state
  const [a, b] = hint(shuffled).state.hint
  if (a === undefined || b === undefined) throw new Error('no hint')
  const matched = tap(tap(shuffled, a).state, b).state
  const again = replay(undo(matched).state, [[a, b]])
  const withHint = hint(again).state
  const free = withHint.hint[0] ?? 0
  return tap(withHint, free).state
}

/** Through JSON, as localStorage would keep it. */
const json = (v: unknown): unknown => JSON.parse(JSON.stringify(v))
const tamper = (g: GameState, change: (raw: Record<string, unknown> & { tiles: Record<string, unknown>[] }) => void) => {
  const raw = JSON.parse(JSON.stringify(g))
  change(raw)
  return raw
}

describe('parseGameState', () => {
  it('reads back a game mid-way exactly, without the selection or hint ring', () => {
    const g = midGame()
    expect(g.selected).not.toBeNull()
    const back = parseGameState(json(g))
    expect(back).toEqual({ ...g, selected: null, hint: [] })
    expect(back?.history.map((e) => e.kind)).toEqual(['match', 'match', 'match', 'shuffle', 'match'])
  })

  it('leaves undo usable all the way back to the deal', () => {
    const g = midGame()
    let back = parseGameState(json(g))
    while (back && back.history.length > 0) back = undo(back).state
    expect(back?.tiles.every((t) => !t.gone)).toBe(true)
    expect(back?.tiles.map((t) => t.face)).toEqual(g.initialFaces)
  })

  it('reads a fresh deal, a won game and every layout', () => {
    const { game, order } = dealt(5)
    expect(parseGameState(json(game))).toEqual(game)
    expect(parseGameState(json(replay(game, order)))?.tiles.every((t) => t.gone)).toBe(true)
    for (const layout of ['medium2', 'hard2'] as const) {
      const rng = seededRng(1)
      const deal = dealPairs(LAYOUTS[layout], pickPairs(LAYOUTS[layout].length / 2, rng), rng)
      if (!deal) throw new Error('no deal')
      const g = createGame(layout, LAYOUTS[layout], deal.faces)
      expect(parseGameState(json(g))).toEqual(g)
    }
  })

  it('rejects anything that is not a game object', () => {
    for (const v of [null, undefined, 3, 'game', [], [midGame()], true]) expect(parseGameState(v)).toBeNull()
  })

  it('rejects a truncated game', () => {
    const g = midGame()
    expect(parseGameState(tamper(g, (r) => r.tiles.pop()))).toBeNull()
    expect(parseGameState(tamper(g, (r) => delete r.history))).toBeNull()
    expect(parseGameState(tamper(g, (r) => delete r.undosUsed))).toBeNull()
    expect(parseGameState(tamper(g, (r) => (r.initialFaces = g.initialFaces.slice(1))))).toBeNull()
  })

  it('rejects wrong types', () => {
    const g = midGame()
    const cases: ((r: Record<string, unknown> & { tiles: Record<string, unknown>[] }) => void)[] = [
      (r) => (r.hintsUsed = '1'),
      (r) => (r.undosUsed = -1),
      (r) => (r.undosUsed = 1.5),
      (r) => (r.layout = 5),
      (r) => Reflect.set(r, 'tiles', {}),
      (r) => ((r.tiles[0] ?? {}).gone = 'no'),
      (r) => ((r.tiles[0] ?? {}).face = 'x9'),
      (r) => ((r.tiles[0] ?? {}).face = null),
      (r) => ((r.tiles[0] ?? {}).id = '0'),
      (r) => (r.history = [{ kind: 'match', ids: ['0', '1'] }]),
      (r) => (r.history = [{ kind: 'match', ids: [0, 1, 2] }]),
      (r) => (r.history = [{ kind: 'jump' }]),
    ]
    for (const change of cases) expect(parseGameState(tamper(g, change))).toBeNull()
  })

  it('rejects an unknown or foreign layout', () => {
    const g = midGame()
    for (const layout of ['pyramid', 'constructor', '__proto__', 'toString', 'medium2', 'hard2', 'easy', 'medium', 'turtle']) {
      expect(parseGameState(tamper(g, (r) => (r.layout = layout)))).toBeNull()
    }
  })

  it('rejects tampered tile positions and duplicate ids', () => {
    const g = midGame()
    expect(parseGameState(tamper(g, (r) => ((r.tiles[3] ?? {}).x = 40)))).toBeNull()
    expect(parseGameState(tamper(g, (r) => ((r.tiles[3] ?? {}).layer = 1)))).toBeNull()
    expect(parseGameState(tamper(g, (r) => ((r.tiles[1] ?? {}).id = 0)))).toBeNull()
    expect(parseGameState(tamper(g, (r) => r.tiles.reverse()))).toBeNull()
  })

  it('rejects removed tiles that the history does not explain', () => {
    const g = midGame()
    const kept = g.tiles.find((t) => !t.gone)?.id ?? -1
    const gone = g.tiles.find((t) => t.gone)?.id ?? -1
    expect(parseGameState(tamper(g, (r) => ((r.tiles[kept] ?? {}).gone = true)))).toBeNull()
    expect(parseGameState(tamper(g, (r) => ((r.tiles[gone] ?? {}).gone = false)))).toBeNull()
    expect(parseGameState(tamper(g, (r) => (r.history = [])))).toBeNull()
    expect(parseGameState(tamper(g, (r) => (r.history = g.history.slice(0, -1))))).toBeNull()
  })

  it('rejects a history that could not have been played', () => {
    const { game, order } = dealt(5)
    const [first] = order
    if (!first) throw new Error('no order')
    const blocked = game.tiles.find((t) => t.layer === 0 && t.x === 2 && t.y === 2)?.id ?? -1
    const twin = game.tiles.find((t) => t.id !== blocked && t.face === game.tiles[blocked]?.face)?.id ?? -1
    const asIfMatched = (ids: [number, number]) =>
      tamper(game, (r) => {
        r.history = [{ kind: 'match', ids }]
        for (const id of ids) (r.tiles[id] ?? {}).gone = true
      })
    expect(parseGameState(asIfMatched(first))).not.toBeNull()
    expect(parseGameState(asIfMatched([blocked, twin]))).toBeNull()
    expect(parseGameState(asIfMatched([first[0], first[0]]))).toBeNull()
    const other = game.tiles.find((t) => t.face !== game.tiles[first[0]]?.face && !first.includes(t.id))?.id ?? -1
    expect(parseGameState(asIfMatched([first[0], other]))).toBeNull()
  })

  it('rejects faces changed without a shuffle, or a shuffle that moved removed tiles', () => {
    const { game, order } = dealt(5)
    const noShuffle = replay(game, order.slice(0, 2))
    const p = noShuffle.tiles.find((t) => !t.gone)
    const q = noShuffle.tiles.find((t) => !t.gone && t.face !== p?.face)
    if (!p || !q) throw new Error('need two faces')
    const swapped = tamper(noShuffle, (r) => {
      ;(r.tiles[p.id] ?? {}).face = q.face
      ;(r.tiles[q.id] ?? {}).face = p.face
    })
    const g = midGame()
    const live = g.tiles.filter((t) => !t.gone)
    const lastShuffle = g.history.map((e) => e.kind).lastIndexOf('shuffle')
    const goneAtShuffle = g.history.slice(0, lastShuffle).flatMap((e) => (e.kind === 'match' ? [...e.ids] : []))
    const movedGone = tamper(g, (r) => {
      const entry = g.history[lastShuffle]
      if (entry?.kind !== 'shuffle') throw new Error('no shuffle')
      const faces = [...entry.faces]
      const [i] = goneAtShuffle
      const j = live[0]?.id
      if (i === undefined || j === undefined) throw new Error('no tiles')
      ;[faces[i], faces[j]] = [faces[j] ?? 'd1', faces[i] ?? 'd1']
      r.history = g.history.map((e, k) => (k === lastShuffle ? { kind: 'shuffle', faces } : e))
    })
    expect(parseGameState(swapped)).toBeNull()
    expect(parseGameState(movedGone)).toBeNull()
  })

  it('rejects two shuffles in a row, which the game merges into one', () => {
    const g = midGame()
    const at = g.history.map((e) => e.kind).lastIndexOf('shuffle')
    const entry = g.history[at]
    if (entry?.kind !== 'shuffle') throw new Error('no shuffle')
    const doubled = tamper(g, (r) => (r.history = [...g.history.slice(0, at), entry, { kind: 'shuffle', faces: entry.faces }, ...g.history.slice(at + 1)]))
    expect(parseGameState(doubled)).toBeNull()
  })

  it('rejects oversized input without walking it', () => {
    const g = midGame()
    const huge = Array.from({ length: MAX_HISTORY + 1 }, () => ({ kind: 'shuffle', faces: g.initialFaces }))
    expect(parseGameState(tamper(g, (r) => (r.history = huge)))).toBeNull()
    expect(parseGameState(tamper(g, (r) => Reflect.set(r, 'tiles', Array.from({ length: 100_000 }, () => r.tiles[0]))))).toBeNull()
    expect(parseGameState(tamper(g, (r) => (r.initialFaces = Array.from({ length: 100_000 }, () => 'd1'))))).toBeNull()
  })

  it('ignores __proto__ keys and never touches Object.prototype', () => {
    const g = midGame()
    const text = JSON.stringify(g).replace('{', '{"__proto__":{"layout":"easy2","polluted":true},')
    const back = parseGameState(JSON.parse(text))
    expect(back).toEqual({ ...g, selected: null, hint: [] })
    expect(Object.getPrototypeOf(back)).toBe(Object.prototype)
    expect('polluted' in {}).toBe(false)
    const only = JSON.parse(JSON.stringify(g).replace('"layout":"easy2"', '"__proto__":{"layout":"easy2"}'))
    expect(parseGameState(only)).toBeNull()
  })
})
