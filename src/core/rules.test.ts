import { describe, expect, it } from 'vitest'
import { isFree } from './rules.ts'
import { LAYOUTS } from './layouts.ts'

describe('isFree on the full layouts', () => {
  it.each([
    ['easy2', 20, 20],
    ['medium2', 28, 30],
    ['hard2', 42, 42],
  ] as const)('%s starts with %i of its %i top tiles free, and no covered tile', (id, free, tops) => {
    const layout = LAYOUTS[id]
    const top = layout.filter((p) => !layout.some((q) => q.x === p.x && q.y === p.y && q.layer > p.layer))
    expect(top).toHaveLength(tops)
    const open = layout.filter((p) => isFree(p, layout))
    expect(open).toHaveLength(free)
    expect(open.every((p) => top.includes(p))).toBe(true)
  })

  it('blocks a top tile of medium2 between two tiles on its layer', () => {
    const middle = LAYOUTS.medium2.find((p) => p.x === 4 && p.y === 2 && p.layer === 2)
    if (!middle) throw new Error('no tile')
    expect(isFree(middle, LAYOUTS.medium2)).toBe(false)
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
