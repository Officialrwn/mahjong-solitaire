import { describe, expect, it } from 'vitest'
import { CARD_KINDS, openAt, totalMs } from './cardKinds.ts'
import { CLOSE_MS, FADE_MS, FLIP_DELAY_MS, FLIP_MS, HOLD_MS, TRAVEL_MS, track } from './flight.ts'

describe('card kinds', () => {
  const { tile, family } = CARD_KINDS

  it('times the tile card as the mockup: open at 0.68 s, gone at 1.2 s, skipped in 0.12 s', () => {
    expect([tile.path.rise, tile.path.flight, tile.open.ms, tile.hold, tile.close.ms]).toEqual([100, 400, 180, 320, 200])
    expect(openAt(tile, false)).toBe(680)
    expect(totalMs(tile, false)).toBe(1200)
    expect(tile.skip).toBe(120)
    expect(tile.open.kind).toBe('pop')
  })

  it('flies the pair into the tile card on a short spiral: a 0.1 s lift of 14 px, then 24 steps to the card', () => {
    const c = { x: 195, y: 422 }
    const frames = track(0, { x: 60, y: 600 }, c, 2, false, { w: 390, h: 844, m: 20 }, tile.path)
    expect(frames).toHaveLength(26)
    expect(frames[1]).toMatchObject({ offset: 0.2, y: 586, s: 1.15 })
    expect(frames.at(-1)?.x).toBeCloseTo(c.x)
    expect(frames.at(-1)?.y).toBeCloseTo(c.y)
    expect(frames.at(-1)).toMatchObject({ offset: 1, s: 2, r: 360 })
  })

  it('fades the tile card in with reduced motion and still has it gone at 1.2 s', () => {
    expect(openAt(tile, true)).toBe(180)
    expect(totalMs(tile, true)).toBe(1200)
  })

  it('keeps the family card as it was: the flip about 3 s in, a 1.8 s hold, closed only by a tap on it', () => {
    expect(family.path.rise + family.path.flight).toBe(TRAVEL_MS)
    expect(openAt(family, false)).toBe(TRAVEL_MS + FLIP_DELAY_MS + FLIP_MS)
    expect(totalMs(family, false)).toBe(TRAVEL_MS + FLIP_DELAY_MS + FLIP_MS + HOLD_MS + CLOSE_MS)
    expect(openAt(family, true)).toBe(FADE_MS)
    expect(family.open.kind).toBe('flip')
    expect(family.skip).toBeNull()
  })

  it('sizes the tile card to fit upright, sideways and small screens (3:4 tile)', () => {
    expect(tile.size(390, 844)).toEqual({ '--th': 280, '--tw': 210 })
    expect(tile.size(844, 390)).toEqual({ '--th': 190, '--tw': 143 })
    expect(tile.size(568, 320)).toEqual({ '--th': 120, '--tw': 90 })
    expect(tile.size(320, 568)).toEqual({ '--th': 267, '--tw': 200 })
    expect(family.size(390, 844)).toEqual({ '--pw': 280 })
  })
})
