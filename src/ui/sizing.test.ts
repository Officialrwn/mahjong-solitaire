import { describe, expect, it } from 'vitest'
import { LAYOUTS, type LayoutId } from '../core/layouts.ts'
import { fitBoard, MAX_TILE, tileRect, type Area } from './sizing.ts'

// Board area left by the chrome in app.css: upright, the 52 px status line and the 90 px
// button bar (66 + 10 + 14); sideways, the 38 px status line and the 128 px button column.
const UPRIGHT: Area = { width: 390, height: 844 - 52 - 90 }
const SIDEWAYS: Area = { width: 844 - 128, height: 390 - 38 }

const CASES: readonly [LayoutId, Area, number][] = [
  ['easy', UPRIGHT, 81.98],
  ['easy', SIDEWAYS, 39.66],
  ['medium', UPRIGHT, 58.37],
  ['medium', SIDEWAYS, 29.99],
  ['turtle', UPRIGHT, 23.64],
  ['turtle', SIDEWAYS, 29.45],
]

describe('fitBoard', () => {
  it.each(CASES)('%s in %o gives %d px tiles that fit, centred', (layout, area, tw) => {
    const g = fitBoard(LAYOUTS[layout], area)
    expect(g.tw).toBeCloseTo(tw, 1)
    expect(g.th).toBeCloseTo((g.tw * 4) / 3, 6)
    expect(g.width).toBeLessThanOrEqual(area.width - 24 + 1e-9)
    expect(g.height).toBeLessThanOrEqual(area.height - 24 + 1e-9)
    expect(g.left).toBeCloseTo((area.width - g.width) / 2, 6)
    expect(g.top).toBeCloseTo((area.height - g.height) / 2, 6)
  })

  it('caps tiles at 120 px on a big screen', () => {
    expect(fitBoard(LAYOUTS.easy, { width: 2000, height: 2000 }).tw).toBe(MAX_TILE)
  })

  it('keeps every tile inside the board box', () => {
    for (const layout of ['easy', 'medium', 'turtle'] as const) {
      const g = fitBoard(LAYOUTS[layout], UPRIGHT)
      for (const p of LAYOUTS[layout]) {
        const r = tileRect(g, p)
        expect(r.left).toBeGreaterThanOrEqual(0)
        expect(r.top).toBeGreaterThanOrEqual(0)
        expect(r.left + r.width).toBeLessThanOrEqual(g.width)
        expect(r.top + r.height).toBeLessThanOrEqual(g.height)
      }
    }
  })
})

describe('tileRect', () => {
  it('shifts each upper layer up-left by 10% of the tile width and insets by the gap', () => {
    const g = fitBoard([{ x: 0, y: 0, layer: 0 }, { x: 0, y: 0, layer: 1 }], { width: 224, height: 224 })
    const low = tileRect(g, { x: 0, y: 0, layer: 0 })
    const high = tileRect(g, { x: 0, y: 0, layer: 1 })
    expect(low.left - high.left).toBeCloseTo(g.tw * 0.1, 6)
    expect(low.top - high.top).toBeCloseTo(g.tw * 0.1, 6)
    expect(high.left).toBeCloseTo(g.gap, 6)
    expect(low.width).toBeCloseTo(g.tw - 2 * g.gap, 6)
  })
})
