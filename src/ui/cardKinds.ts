import {
  BURST_MS, CLOSE_MS, FADE_MS, FAMILY_FLIGHT, FLIP_DELAY_MS, FLIP_MS, FLOWN_FADE_MS, HOLD_MS, RING_MS, RISE_MS,
  SPARKS_PER_TILE, pictureSize, tileCardHeight, type FlightPath,
} from './flight.ts'

/** A family member's card (every 5th match, family feature on) or the matched tile's card (every match, off). */
export type CardKind = 'family' | 'tile'

/** How a card comes and goes, in ms unless said otherwise. */
export interface CardSpec {
  readonly path: FlightPath
  /** Sparkles trailing each flying tile, the first starting `delay` after the flight. */
  readonly sparks: { readonly count: number; readonly delay: number }
  /** The flown tiles fade out at the meeting point. */
  readonly flownFade: number
  /** The flown tiles grow to `share` of what they fly into, at least `min` times their size. */
  readonly meet: { readonly share: number; readonly min: number }
  readonly scrimIn: number
  /** The burst of light and ring at the meeting point (grown to `scale`), and its sparkles. */
  readonly burst: { readonly light: number; readonly ring: number; readonly scale: number; readonly ringScale: number; readonly sparks: number }
  /** The card turns over (after `delay`) or pops in. */
  readonly open: { readonly kind: 'flip' | 'pop'; readonly delay: number; readonly ms: number }
  /** The open card stays this long (`reducedHold` when it only faded in). */
  readonly hold: number
  readonly reducedHold: number
  /** Reduced motion: the card fades in. */
  readonly fadeIn: number
  /** The card shrinks to `scale` and fades (only fades with reduced motion, over `reducedMs`). */
  readonly close: { readonly ms: number; readonly scale: number; readonly reducedMs: number }
  /** A tap anywhere skips the card, fading it out over this; null: only a tap on the open card closes it. */
  readonly skip: number | null
  /** The card's CSS sizes (px) for an app of this size. */
  readonly size: (w: number, h: number) => Readonly<Record<string, number>>
}

export const CARD_KINDS: Readonly<Record<CardKind, CardSpec>> = {
  // Mockup family-cards-v5: about 3 s to the open card, 1.8 s hold.
  family: {
    path: FAMILY_FLIGHT,
    sparks: { count: SPARKS_PER_TILE, delay: 70 },
    flownFade: FLOWN_FADE_MS,
    meet: { share: 0.42, min: 1.3 },
    scrimIn: RISE_MS * 1.5,
    burst: { light: BURST_MS, ring: RING_MS, scale: 1.5, ringScale: 2.4, sparks: 6 },
    open: { kind: 'flip', delay: FLIP_DELAY_MS, ms: FLIP_MS },
    hold: HOLD_MS,
    reducedHold: HOLD_MS,
    fadeIn: FADE_MS,
    close: { ms: CLOSE_MS, scale: 0.6, reducedMs: 220 },
    skip: null,
    size: (w, h) => ({ '--pw': pictureSize(w, h) }),
  },
  // Mockup tile-cards-anim-v1 with a slower flight: 1.65 s in all (lift 0.15, spiral 0.8, pop 0.18, open until 1.45, fade 0.2).
  tile: {
    path: { rise: 150, flight: 800, liftPx: 14, riseScale: 1.15, turns: 1.25, swingPx: 40, steps: 24 },
    sparks: { count: 1, delay: 40 },
    flownFade: 90,
    meet: { share: 0.6, min: 1.2 },
    scrimIn: 150,
    burst: { light: 420, ring: 380, scale: 1.3, ringScale: 2.2, sparks: 0 },
    open: { kind: 'pop', delay: 0, ms: 180 },
    hold: 320,
    // Reduced motion: it fades in over 0.18 s and starts to leave at 1.0 s, gone at 1.2 s.
    reducedHold: 820,
    fadeIn: 180,
    close: { ms: 200, scale: 0.9, reducedMs: 200 },
    skip: 120,
    size: (w, h) => {
      const th = tileCardHeight(w, h)
      return { '--th': th, '--tw': Math.round(th * 0.75) }
    },
  },
}

/** ms from the match until the card is fully open. */
export const openAt = (spec: CardSpec, reduced: boolean): number =>
  reduced ? spec.fadeIn : spec.path.rise + spec.path.flight + spec.open.delay + spec.open.ms

/** ms from the match until the card is gone, when nobody taps it. */
export const totalMs = (spec: CardSpec, reduced: boolean): number =>
  openAt(spec, reduced) + (reduced ? spec.reducedHold : spec.hold) + (reduced ? spec.close.reducedMs : spec.close.ms)
