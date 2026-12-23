import { expect, it } from 'vitest'
import { newGame, tap } from '../src/core/game.ts'
import { randomInt, seededRng } from '../src/core/rng.ts'
import { freeGroups, isFree } from '../src/core/rules.ts'
import { freeSpots, stackBoard, stuckShare } from './playouts.mjs'

it('the quick stack board has the same free tiles as the game, all through a random game', () => {
  for (const layout of ['hard2', 'bridge', 'block', 'ring', 'valley']) {
    const rng = seededRng(3)
    const board = stackBoard(layout)
    let game = newGame(layout, rng)
    for (;;) {
      const live = game.tiles.filter((t) => !t.gone)
      const tops = board.map((s) => s.ids.filter((id) => !game.tiles[id].gone).length)
      const quick = freeSpots(board, tops).map((i) => board[i].ids[tops[i] - 1])
      expect(quick.sort((a, b) => a - b)).toEqual(live.filter((t) => isFree(t, live)).map((t) => t.id))
      const pairs = freeGroups(live).filter((ids) => ids.length > 1)
      if (pairs.length === 0) break
      const [a, b] = pairs[randomInt(rng, pairs.length)]
      game = tap(tap(game, a).state, b).state
    }
  }
})

it('the stuck share is a repeatable percentage', () => {
  const faces = newGame('hard2', seededRng(5)).initialFaces
  const share = stuckShare('hard2', faces, 40, seededRng(1))
  expect(share).toBeGreaterThan(0)
  expect(share).toBeLessThan(100)
  expect(stuckShare('hard2', faces, 40, seededRng(1))).toBe(share)
})
