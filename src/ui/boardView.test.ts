import { describe, expect, it } from 'vitest'
import { createGame, hint, tap } from '../core/game.ts'
import { LAYOUTS, type Position } from '../core/layouts.ts'
import { boardView, tapTarget } from './boardView.ts'

const pos: Position[] = [
  { x: 2, y: 0, layer: 1 },
  { x: 0, y: 0, layer: 0 },
  { x: 2, y: 0, layer: 0 },
  { x: 4, y: 0, layer: 0 },
]
const game = createGame('easy2', pos, ['d1', 'd1', 'b2', 'b2'])

describe('boardView', () => {
  it('draws lower layers first and marks free tiles', () => {
    const v = boardView(game, [])
    expect(v.map((x) => x.tile.id)).toEqual([1, 2, 3, 0])
    expect(v.map((x) => x.free)).toEqual([true, false, true, true])
  })

  it('marks the selected tile and the hint pair', () => {
    expect(boardView(tap(game, 1).state, []).find((x) => x.selected)?.tile.id).toBe(1)
    expect(boardView(hint(game).state, []).filter((x) => x.hint).map((x) => x.tile.id)).toEqual([1, 0])
  })

  it('keeps just-matched tiles as going, not free, and drops other removed tiles', () => {
    const matched = tap(tap(game, 0).state, 1).state
    const v = boardView(matched, [0, 1])
    expect(v.filter((x) => x.going).map((x) => x.tile.id)).toEqual([1, 0])
    expect(v.filter((x) => x.going).some((x) => x.free)).toBe(false)
    expect(boardView(matched, []).map((x) => x.tile.id)).toEqual([2, 3])
    expect(boardView(matched, [0, 1], [0, 1]).filter((x) => x.flown).map((x) => x.tile.id)).toEqual([1, 0])
    expect(boardView(matched, [0, 1], [2]).some((x) => x.flown)).toBe(false)
  })
})

describe('tapTarget', () => {
  const tiles = LAYOUTS.hard2.map((p, id) => ({ ...p, id, gone: false }))
  const stackAt = (x: number, y: number) => tiles.filter((t) => t.x === x && t.y === y).map((t) => t.id)
  const without = (...ids: number[]) => tiles.map((t) => ({ ...t, gone: ids.includes(t.id) }))

  it('takes a tap on any tile of a stack as a tap on its top tile, for every stack', () => {
    for (const { x, y } of tiles.filter((t) => t.layer === 0)) {
      const stack = stackAt(x, y)
      expect(stack.map((id) => tapTarget(tiles, id, true))).toEqual(stack.map(() => stack.at(-1)))
    }
  })

  it('takes the next tile down once the top ones are gone', () => {
    const [bottom = -1, second = -1, third = -1, fourth = -1, top = -1] = stackAt(4, 4)
    expect(tapTarget(without(top), bottom, true)).toBe(fourth)
    expect(tapTarget(without(top, fourth, third), bottom, true)).toBe(second)
    expect(tapTarget(without(top, fourth, third, second), bottom, true)).toBe(bottom)
  })

  it('keeps the tile itself when it was not tapped on the screen (keyboard, screen reader)', () => {
    for (const { id } of tiles) expect(tapTarget(tiles, id, false)).toBe(id)
  })
})
