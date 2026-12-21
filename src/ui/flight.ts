/** The family card's Spiral + glow flight and card flip (mockup v5 timing), as pure keyframe maths. */

/** ms: the pair lifts and starts to glow, then spirals into the middle (2.0 s to the meeting point). */
export const RISE_MS = 300
export const FLIGHT_MS = 1700
export const TRAVEL_MS = RISE_MS + FLIGHT_MS
/** ms: the burst, ring and burst sparkles at the meeting point; the flown tiles fade meanwhile. */
export const BURST_MS = 760
export const RING_MS = 700
export const BURST_SPARK_MS = 680
export const FLOWN_FADE_MS = 260
/** ms: the card turns over (back, edge-on, face) shortly after the meeting: open at about 3.05 s. */
export const FLIP_DELAY_MS = 150
export const FLIP_MS = 900
/** ms the open card stays before it shrinks away; a tap closes it sooner. */
export const HOLD_MS = 1800
export const CLOSE_MS = 240
/** Reduced motion: the card and scrim only cross-fade. */
export const FADE_MS = 260
export const SPARKS_PER_TILE = 2
const SPIN_DEG = 360

/** How a matched pair flies: it lifts (ms, px, scale), then follows an inward spiral (ms, turns, swing in px). */
export interface FlightPath {
  readonly rise: number
  readonly flight: number
  readonly liftPx: number
  readonly riseScale: number
  readonly turns: number
  readonly swingPx: number
  /** Keyframes along the spiral. */
  readonly steps: number
}

/** The family card's flight. */
export const FAMILY_FLIGHT: FlightPath = { rise: RISE_MS, flight: FLIGHT_MS, liftPx: 18, riseScale: 1.18, turns: 2.3, swingPx: 90, steps: 36 }

export interface Point {
  readonly x: number
  readonly y: number
}

export interface Frame extends Point {
  readonly offset: number
  /** Scale and rotation (degrees). */
  readonly s: number
  readonly r: number
}

/** The screen, and how far from its edges a flying tile's centre stays. */
export interface Box {
  readonly w: number
  readonly h: number
  readonly m: number
}

/** Cubic ease-in-out. */
export const easeInOut = (u: number): number => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2)

/** A point on the inward spiral from `p` to the centre `c` (u from 0 to 1), swinging out on the way. */
export function spiralAt(p: Point, c: Point, u: number, path: Pick<FlightPath, 'turns' | 'swingPx'> = FAMILY_FLIGHT): Point {
  const r0 = Math.hypot(p.x - c.x, p.y - c.y)
  const a = Math.atan2(p.y - c.y, p.x - c.x) + u * Math.PI * path.turns
  const r = r0 * (1 - u) + path.swingPx * Math.sin(Math.PI * u)
  return { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r }
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/**
 * Keyframes for one flying tile (`spark` false) or sparkle: it lifts in place, then follows the eased
 * spiral to `c`, growing to `k`, spinning a full turn (the two tiles of a pair turn opposite ways).
 */
export function track(j: number, p: Point, c: Point, k: number, spark: boolean, box: Box, path: FlightPath = FAMILY_FLIGHT): Frame[] {
  const sign = j ? -1 : 1
  const lift = path.rise / (path.rise + path.flight)
  const start = { x: p.x, y: p.y - path.liftPx }
  const frames: Frame[] = [
    { offset: 0, x: p.x, y: p.y, s: 1, r: 0 },
    { offset: lift, ...start, s: path.riseScale, r: sign * 4 },
  ]
  for (let i = 1; i <= path.steps; i++) {
    const v = i / path.steps
    const u = easeInOut(v)
    const q = spiralAt(start, c, u, path)
    frames.push({
      offset: lift + (1 - lift) * v,
      x: clamp(q.x, box.m, box.w - box.m),
      y: clamp(q.y, box.m, box.h - box.m),
      s: path.riseScale + (k - path.riseScale) * u,
      r: sign * SPIN_DEG * u + (spark ? u * 180 : 0),
    })
  }
  return frames
}

export const transformOf = (f: Frame): string => `translate(${f.x}px,${f.y}px) rotate(${f.r}deg) scale(${f.s})`

/** How big the flown tiles grow: `share` of what they fly into (42% of the family card), never less than `min`. */
export const meetScale = (cardHeight: number, tileHeight: number, share = 0.42, min = 1.3): number => Math.max(min, (cardHeight * share) / tileHeight)

/** The card picture's side in px for an app of this size (280 upright, smaller sideways). */
export const pictureSize = (w: number, h: number): number => Math.round(Math.max(120, Math.min(280, w - 90, h - 190)))

/** The tile card's tile height (3:4) for an app of this size: 280 upright, smaller sideways and on small screens. */
export const tileCardHeight = (w: number, h: number): number => Math.round(Math.max(110, Math.min(280, h - 200, (w - 120) / 0.75)))

/** The card turning over; `a` 180 for its back, 0 for its face (both share one rotation). */
export const flipFrames = (a: number): Keyframe[] => [
  { transform: `perspective(1000px) rotateY(${a - 180}deg) scale(.35)`, opacity: 0 },
  { offset: 0.12, opacity: 1 },
  { offset: 0.5, transform: `perspective(1000px) rotateY(${a - 90}deg) scale(.7)` },
  { transform: `perspective(1000px) rotateY(${a}deg) scale(1)`, opacity: 1 },
]
