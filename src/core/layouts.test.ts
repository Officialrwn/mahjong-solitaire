import { describe, expect, it } from 'vitest'
import { LAYOUTS } from './layouts.ts'

describe('layouts', () => {
  it.each([
    ['easy', 36],
    ['medium', 72],
    ['turtle', 144],
  ] as const)('%s has %i tiles, all at unique positions', (id, n) => {
    const layout = LAYOUTS[id]
    expect(layout).toHaveLength(n)
    expect(new Set(layout.map((p) => `${p.x},${p.y},${p.layer}`)).size).toBe(n)
  })

  it('medium is 6 wide by 8 tall with 48, 16 and 8 tiles per layer', () => {
    const m = LAYOUTS.medium
    const onLayer = (l: number) => m.filter((p) => p.layer === l)
    expect([0, 1, 2].map((l) => onLayer(l).length)).toEqual([48, 16, 8])
    expect(Math.max(...m.map((p) => p.x)) / 2 + 1).toBe(6)
    expect(Math.max(...m.map((p) => p.y)) / 2 + 1).toBe(8)
  })

  it('turtle has the mockup layer sizes', () => {
    const layerSizes = [0, 1, 2, 3, 4].map((l) => LAYOUTS.turtle.filter((p) => p.layer === l).length)
    expect(layerSizes).toEqual([87, 36, 16, 4, 1])
  })
})
