import { describe, expect, it } from 'vitest'
import { RISE_MS, TRAVEL_MS, easeInOut, flipFrames, meetScale, pictureSize, spiralAt, track } from './flight.ts'

describe('the flight', () => {
  const box = { w: 390, h: 844, m: 20 }
  const p = { x: 60, y: 600 }
  const c = { x: 195, y: 422 }

  it('eases from 0 to 1 symmetrically', () => {
    expect([easeInOut(0), easeInOut(0.5), easeInOut(1)]).toEqual([0, 0.5, 1])
    expect(easeInOut(0.25) + easeInOut(0.75)).toBeCloseTo(1)
  })

  it('spirals from the tile to the centre', () => {
    expect(spiralAt(p, c, 0).x).toBeCloseTo(p.x)
    expect(spiralAt(p, c, 0).y).toBeCloseTo(p.y)
    expect(spiralAt(p, c, 1).x).toBeCloseTo(c.x)
    expect(spiralAt(p, c, 1).y).toBeCloseTo(c.y)
  })

  it('lifts in place, then flies to the centre at full size and a full turn, inside the screen', () => {
    const frames = track(0, p, c, 3, false, box)
    expect(frames[0]).toEqual({ offset: 0, x: p.x, y: p.y, s: 1, r: 0 })
    expect(frames[1]).toMatchObject({ offset: RISE_MS / TRAVEL_MS, x: p.x, y: p.y - 18, s: 1.18 })
    const end = frames.at(-1)
    expect(end?.offset).toBe(1)
    expect(end?.x).toBeCloseTo(c.x)
    expect(end?.y).toBeCloseTo(c.y)
    expect(end).toMatchObject({ s: 3, r: 360 })
    expect(track(1, p, c, 3, false, box).at(-1)?.r).toBe(-360)
    for (const f of frames) {
      expect(f.x).toBeGreaterThanOrEqual(box.m)
      expect(f.x).toBeLessThanOrEqual(box.w - box.m)
    }
    expect(frames.map((f) => f.offset)).toEqual([...frames.map((f) => f.offset)].sort((a, b) => a - b))
  })

  it('sizes the card picture and the meeting tiles for the screen', () => {
    expect(pictureSize(390, 844)).toBe(280)
    expect(pictureSize(844, 390)).toBe(200)
    expect(pictureSize(300, 300)).toBe(120)
    expect(meetScale(500, 50)).toBeCloseTo(4.2)
    expect(meetScale(100, 100)).toBe(1.3)
  })

  it('turns the back from facing the viewer to edge-on as the face turns from edge-on to flat', () => {
    expect(flipFrames(180)[0]?.transform).toContain('rotateY(0deg)')
    expect(flipFrames(180)[2]?.transform).toContain('rotateY(90deg)')
    expect(flipFrames(0)[2]?.transform).toContain('rotateY(-90deg)')
    expect(flipFrames(0)[3]?.transform).toContain('rotateY(0deg) scale(1)')
  })
})
