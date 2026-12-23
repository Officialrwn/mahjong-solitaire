import { describe, expect, it } from 'vitest'
import { LAYOUTS, type LayoutId } from '../core/layouts.ts'
import { fitBoard, MAX_TILE, tileRect, type Area } from './sizing.ts'
import { sideBySide } from './split.ts'

// Board area left by the chrome in app.css: upright, the 28 px status line and the 58 px
// button bar (44 + 6 + 8); sideways, the 28 px status line and the 104 px button column.
const upright = (width: number, height: number): Area => ({ width, height: height - 28 - 58 })
const sideways = (width: number, height: number): Area => ({ width: width - 104, height: height - 28 })
const UPRIGHT = upright(390, 844)

// The approved mockup's drawn tile widths (without the gap), to the nearest px.
const SAFARI = upright(393, 659)
const SMALL = upright(375, 553)
const TURNED = sideways(734, 340)
const CASES: readonly [LayoutId, Area, number][] = [
  ['easy2', SAFARI, 77], ['medium2', SAFARI, 64], ['hard2', SAFARI, 54],
  ['easy2', SMALL, 62], ['medium2', SMALL, 52], ['hard2', SMALL, 44],
  ['easy2', TURNED, 67], ['medium2', TURNED, 54], ['hard2', TURNED, 45],
]

describe('fitBoard', () => {
  it.each(CASES)('%s in %o gives %d px tiles that fit, centred', (layout, area, drawn) => {
    const g = fitBoard(area === TURNED ? LAYOUTS[layout].map(sideBySide(LAYOUTS[layout])) : LAYOUTS[layout], area)
    expect(Math.abs(g.tw - 2 * g.gap - drawn)).toBeLessThan(1)
    expect(g.th).toBeCloseTo((g.tw * 4) / 3, 6)
    expect(g.width).toBeLessThanOrEqual(area.width - 12 + 1e-9)
    expect(g.height).toBeLessThanOrEqual(area.height - 12 + 1e-9)
    expect(g.left).toBeCloseTo((area.width - g.width) / 2, 6)
    expect(g.top).toBeCloseTo((area.height - g.height) / 2, 6)
  })

  // Every iPhone size in docs/design.md; the Home Screen app keeps its safe areas free (59 + 34 px).
  it.each([SAFARI, upright(393, 852 - 59 - 34), SMALL, TURNED])('no board has smaller tiles than hard2 in %o', (area) => {
    const width = (layout: LayoutId) => {
      const tiles = LAYOUTS[layout]
      return fitBoard(area === TURNED ? tiles.map(sideBySide(tiles)) : tiles, area).tw
    }
    for (const layout of ['bridge', 'block', 'ring', 'valley'] as const) expect(width(layout), layout).toBeGreaterThanOrEqual(width('hard2') - 1e-9)
  })

  it('caps tiles at 120 px on a big screen', () => {
    expect(fitBoard(LAYOUTS.easy2, { width: 2000, height: 2000 }).tw).toBe(MAX_TILE)
  })

  it('keeps every tile inside the board box', () => {
    for (const layout of ['easy2', 'medium2', 'hard2'] as const) {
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
    const g = fitBoard([{ x: 0, y: 0, layer: 0 }, { x: 0, y: 0, layer: 1 }], { width: 212, height: 212 })
    const low = tileRect(g, { x: 0, y: 0, layer: 0 })
    const high = tileRect(g, { x: 0, y: 0, layer: 1 })
    expect(low.left - high.left).toBeCloseTo(g.tw * 0.1, 6)
    expect(low.top - high.top).toBeCloseTo(g.tw * 0.1, 6)
    expect(high.left).toBeCloseTo(g.gap, 6)
    expect(low.width).toBeCloseTo(g.tw - 2 * g.gap, 6)
  })
})
