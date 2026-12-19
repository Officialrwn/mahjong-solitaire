import { describe, expect, it } from 'vitest'
import { isFree } from './rules.ts'
import { LAYOUTS, type Position } from './layouts.ts'

const turtle = LAYOUTS.turtle
const at = (x: number, y: number, layer: number): Position => {
  const p = turtle.find((t) => t.x === x && t.y === y && t.layer === layer)
  if (!p) throw new Error(`no tile at ${x},${y},${layer}`)
  return p
}

describe('isFree on the full Turtle', () => {
  it('frees the left end tile at x 0', () => {
    expect(isFree(at(0, 7, 0), turtle)).toBe(true)
  })

  it('blocks the right end tile at x 26 (neighbours on both sides)', () => {
    expect(isFree(at(26, 7, 0), turtle)).toBe(false)
  })

  it('frees the outermost right tile at x 28', () => {
    expect(isFree(at(28, 7, 0), turtle)).toBe(true)
  })

  it('frees the top tile at x 13 layer 4, and it covers the four tiles under it', () => {
    expect(isFree(at(13, 7, 4), turtle)).toBe(true)
    for (const [x, y] of [[12, 6], [14, 6], [12, 8], [14, 8]] as const) expect(isFree(at(x, y, 3), turtle)).toBe(false)
  })

  it('frees the end tiles of a row but not the middle ones', () => {
    expect(isFree(at(2, 0, 0), turtle)).toBe(true)
    expect(isFree(at(24, 0, 0), turtle)).toBe(true)
    expect(isFree(at(4, 0, 0), turtle)).toBe(false)
  })
})

describe('isFree on small boards', () => {
  const a = { x: 0, y: 0, layer: 0 }
  const b = { x: 2, y: 0, layer: 0 }
  const c = { x: 4, y: 0, layer: 0 }

  it('blocks a tile with neighbours on both sides', () => {
    expect(isFree(b, [a, b, c])).toBe(false)
    expect(isFree(b, [a, b])).toBe(true)
    expect(isFree(b, [b, c])).toBe(true)
  })

  it('blocks a tile under another, even with both sides open', () => {
    const top = { x: 0, y: 0, layer: 1 }
    expect(isFree(a, [a, top])).toBe(false)
    expect(isFree(top, [a, top])).toBe(true)
  })

  it('blocks a tile half-covered by a tile above', () => {
    expect(isFree(a, [a, { x: 1, y: 1, layer: 1 }])).toBe(false)
    expect(isFree(a, [a, { x: 2, y: 0, layer: 1 }])).toBe(true)
  })

  it('counts a half-row offset neighbour as a side neighbour', () => {
    expect(isFree(b, [{ x: 0, y: 1, layer: 0 }, b, { x: 4, y: -1, layer: 0 }])).toBe(false)
    expect(isFree(b, [{ x: 0, y: 2, layer: 0 }, b, c])).toBe(true)
  })
})
