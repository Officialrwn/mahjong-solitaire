import { describe, expect, it } from 'vitest'
import { dealPairs, reshuffle } from './deal.ts'
import { LAYOUTS, type LayoutId } from './layouts.ts'
import { pickPairs } from './tiles.ts'
import { seededRng } from './rng.ts'
import { createGame, liveTiles, shuffle, status, tap } from './game.ts'
import { replay } from './testHelpers.ts'

const sorted = (faces: readonly string[]) => [...faces].sort()

describe.each(['easy', 'medium', 'turtle'] as LayoutId[])('deals on %s', (layout) => {
  const positions = LAYOUTS[layout]

  it('1,000 deals replayed in their removal order are won', () => {
    for (let seed = 0; seed < 1000; seed++) {
      const rng = seededRng(seed)
      const pairs = pickPairs(positions.length / 2, rng)
      const deal = dealPairs(positions, pairs, rng)
      if (!deal) throw new Error(`seed ${seed}: no deal`)
      expect(sorted(deal.faces)).toEqual(sorted(pairs.flat()))
      const end = replay(createGame(layout, positions, deal.faces), deal.order)
      expect(status(end)).toBe('won')
    }
  }, 60_000)

  it('a shuffle mid-game keeps the faces and stays winnable', () => {
    for (let seed = 0; seed < 50; seed++) {
      const rng = seededRng(seed)
      const deal = dealPairs(positions, pickPairs(positions.length / 2, rng), rng)
      if (!deal) throw new Error('no deal')
      const mid = replay(createGame(layout, positions, deal.faces), deal.order.slice(0, 5))
      const live = liveTiles(mid)
      const out = shuffle(mid, seededRng(seed + 1))
      expect(out.result).toBe('shuffled')
      expect(sorted(liveTiles(out.state).map((t) => t.face))).toEqual(sorted(live.map((t) => t.face)))
      const again = reshuffle(live, live.map((t) => t.face), seededRng(seed + 1))
      if (!again) throw new Error('no reshuffle')
      expect(liveTiles(out.state).map((t) => t.face)).toEqual(again.faces)
      const order = again.order.map(([a, b]) => [live[a]?.id ?? -1, live[b]?.id ?? -1] as const)
      expect(status(replay(out.state, order))).toBe('won')
    }
  })
})

describe('dealPairs', () => {
  it('returns null when no deal is possible (two stacked tiles)', () => {
    const stack = [{ x: 0, y: 0, layer: 0 }, { x: 0, y: 0, layer: 1 }]
    expect(dealPairs(stack, [['d1', 'd1']], seededRng(1))).toBeNull()
  })

  it('rejects a pair count that does not fill the positions', () => {
    expect(() => dealPairs(LAYOUTS.easy, [['d1', 'd1']], seededRng(1))).toThrow()
  })
})

describe('tap on a deal', () => {
  it('a blocked tile reports blocked', () => {
    const rng = seededRng(3)
    const deal = dealPairs(LAYOUTS.turtle, pickPairs(72, rng), rng)
    if (!deal) throw new Error('no deal')
    const game = createGame('turtle', LAYOUTS.turtle, deal.faces)
    const blocked = LAYOUTS.turtle.findIndex((p) => p.x === 26)
    expect(tap(game, blocked).result).toBe('blocked')
  })
})
