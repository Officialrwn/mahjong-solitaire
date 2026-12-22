import { describe, expect, it } from 'vitest'
import { LAYOUTS } from '../core/layouts.ts'
import { randomInt, seededRng } from '../core/rng.ts'
import { isFree } from '../core/rules.ts'
import { fitBoard, tileRect } from './sizing.ts'
import { sideBySide } from './split.ts'

const IDS = ['easy2', 'medium2', 'hard2'] as const

describe.each(IDS)('sideBySide on %s', (id) => {
  const layout = LAYOUTS[id]
  const place = sideBySide(layout)

  it('leaves the same tiles free as upright on 2,000 partly cleared boards', () => {
    const rng = seededRng(11)
    for (let board = 0; board < 2000; board++) {
      // Taken off in any order a game could: free tiles only, a random number of them.
      let left = [...layout]
      for (let n = randomInt(rng, layout.length); n > 0; n -= 6) {
        const free = left.filter((p) => isFree(p, left))
        const taken = new Set(Array.from({ length: 6 }, () => free[randomInt(rng, free.length)]))
        left = left.filter((p) => !taken.has(p))
      }
      const placed = left.map(place)
      expect(placed.map((p) => isFree(p, placed))).toEqual(left.map((p) => isFree(p, left)))
    }
  }, 60_000)

  it('gives larger tiles sideways than the whole board, none on top of a tile of the other half', () => {
    const area = { width: 630, height: 312 }
    const placed = layout.map(place)
    const g = fitBoard(placed, area)
    expect(g.tw).toBeGreaterThan(fitBoard(layout, area).tw)
    const half = (right: boolean) => placed.filter((_, i) => (placed[i] !== layout[i]) === right).map((p) => tileRect(g, p))
    const leftEnd = Math.max(...half(false).map((r) => r.left + r.width)) + g.side
    expect(leftEnd).toBeLessThan(Math.min(...half(true).map((r) => r.left)))
  })
})

describe('sideBySide', () => {
  it('puts the top rows left and the bottom rows right, the odd row on the left', () => {
    const place = sideBySide(LAYOUTS.hard2)
    expect(place({ x: 0, y: 6, layer: 1 })).toEqual({ x: 0, y: 6, layer: 1 })
    expect(place({ x: 0, y: 8, layer: 1 })).toEqual({ x: 13, y: 1, layer: 1 })
    expect(place({ x: 10, y: 12, layer: 0 })).toEqual({ x: 23, y: 5, layer: 0 })
    expect(sideBySide(LAYOUTS.medium2)({ x: 0, y: 6, layer: 0 })).toEqual({ x: 11, y: 0, layer: 0 })
  })

  it('leaves a board of one row as it is', () => {
    const row = [{ x: 0, y: 0, layer: 0 }, { x: 4, y: 0, layer: 0 }]
    expect(row.map(sideBySide(row))).toEqual(row)
  })
})
