import type { CardSpec } from './cardKinds.ts'
import { BURST_SPARK_MS, flipFrames, meetScale, track, transformOf, type Box, type Point } from './flight.ts'

/**
 * The overlay's parts: the flight adds its tiles, sparkles, burst and card back to `layer` only. The tiles
 * fly at `aim` (the card, or the large tile on it).
 */
export interface FlightParts {
  readonly overlay: HTMLElement
  readonly layer: HTMLElement
  readonly scrim: HTMLElement
  readonly card: HTMLElement
  readonly aim: HTMLElement
}

/** A running animation: `stop` removes everything it started, `pause` freezes it where it is. */
export interface Running {
  readonly stop: () => void
  readonly pause: () => void
}

const STAR =
  '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0 Q9 7 16 8 Q9 9 8 16 Q7 9 0 8 Q7 7 8 0Z" fill="#ffd86b"/><circle cx="8" cy="8" r="2" fill="#fffbe8"/></svg>'
const EASE_OUT = 'cubic-bezier(.2,.6,.3,1)'

/** Everything a run starts, so stopping it (unmount, a closed card) leaves no animation, timer or node behind. */
class Run {
  private readonly animations: Animation[] = []
  private readonly timers: ReturnType<typeof setTimeout>[] = []
  private readonly nodes: Element[] = []
  private stopped = false

  constructor(private readonly layer: HTMLElement) {}

  add(className: string, html = ''): HTMLElement {
    const el = document.createElement(className === 'fback' ? 'div' : 'span')
    el.className = className
    el.innerHTML = html
    this.layer.appendChild(el)
    this.nodes.push(el)
    return el
  }

  animate(el: Element, frames: Keyframe[], options: KeyframeAnimationOptions, then?: () => void): void {
    const a = el.animate(frames, options)
    this.animations.push(a)
    if (then) a.finished.then(() => !this.stopped && then(), () => {})
  }

  later(ms: number, fn: () => void): void {
    this.timers.push(setTimeout(() => !this.stopped && fn(), ms))
  }

  stop = (): void => {
    this.stopped = true
    for (const t of this.timers) clearTimeout(t)
    for (const a of this.animations) a.cancel()
    for (const n of this.nodes) n.remove()
  }

  pause = (): void => {
    for (const t of this.timers) clearTimeout(t)
    for (const a of this.animations) a.pause()
  }
}

const centre = (r: DOMRect, origin: DOMRect): Point => ({ x: r.left - origin.left + r.width / 2, y: r.top - origin.top + r.height / 2 })

function flyTile(run: Run, spec: CardSpec, tile: HTMLElement, j: number, origin: DOMRect, c: Point, k: number): void {
  const r = tile.getBoundingClientRect()
  const face = tile.querySelector('.f')
  const fly = run.add('fly', '<span class="glow"></span>')
  if (face) fly.appendChild(face.cloneNode(true))
  fly.style.cssText = `left:${-r.width / 2}px;top:${-r.height / 2}px;width:${r.width}px;height:${r.height}px;z-index:${4 - j}`
  const p = centre(r, origin)
  const box: Box = { w: origin.width, h: origin.height, m: r.width * 0.7 }
  const { path } = spec
  const travel = path.rise + path.flight
  const lift = path.rise / travel
  const timing = { duration: travel, easing: 'linear', fill: 'forwards' } as const
  run.animate(fly, track(j, p, c, k, false, box, path).map((f) => ({ offset: f.offset, transform: transformOf(f) })), timing)
  const glow = fly.firstElementChild
  if (glow) run.animate(glow, [{ opacity: 0 }, { offset: lift, opacity: 1 }, { opacity: 1 }], timing)
  for (let i = 0; i < spec.sparks.count; i++) {
    const size = 1 - i * 0.15
    const jit = (i % 2 ? 1 : -1) * (4 + i * 3)
    const frames = track(j, p, c, 1, true, box, path)
    const keyframes = frames.map((f, n) => ({
      offset: f.offset,
      transform: `translate(${f.x + jit}px,${f.y - jit}px) rotate(${f.r}deg) scale(${(f.offset < lift ? 0.4 : size) * (1 - 0.5 * f.offset)})`,
      opacity: f.offset < lift || n === frames.length - 1 ? 0 : 0.95 - i * 0.12,
    }))
    run.animate(run.add('spark', STAR), keyframes, { ...timing, delay: spec.sparks.delay + i * 55 })
  }
  run.later(travel, () => run.animate(fly, [{ opacity: 1 }, { opacity: 0 }], { duration: spec.flownFade, fill: 'forwards' }, () => fly.remove()))
}

function burst(run: Run, spec: CardSpec, c: Point): void {
  const { light, ring, scale, ringScale, sparks } = spec.burst
  const at = `translate(${c.x}px,${c.y}px)`
  const timing = { easing: EASE_OUT, fill: 'forwards' } as const
  run.animate(run.add('burst'), [{ transform: `${at} scale(.2)`, opacity: 0 }, { offset: 0.25, opacity: 1 }, { transform: `${at} scale(${scale})`, opacity: 0 }], { ...timing, duration: light })
  run.animate(run.add('ring'), [{ transform: `${at} scale(.3)`, opacity: 0.9 }, { transform: `${at} scale(${ringScale})`, opacity: 0 }], { ...timing, duration: ring })
  for (let i = 0; i < sparks; i++) {
    const a = (i * Math.PI * 2) / sparks + 0.3
    const r = 70 + (i % 2) * 25
    const to = `translate(${c.x + Math.cos(a) * r}px,${c.y + Math.sin(a) * r}px) rotate(90deg) scale(.9)`
    run.animate(run.add('spark', STAR), [{ transform: `${at} scale(.5)`, opacity: 1 }, { transform: to, opacity: 0 }], { ...timing, duration: BURST_SPARK_MS })
  }
}

function flip(run: Run, spec: CardSpec, card: HTMLElement, origin: DOMRect, onOpen: () => void): void {
  const cr = card.getBoundingClientRect()
  const back = run.add('fback', STAR)
  back.style.cssText = `left:${cr.left - origin.left}px;top:${cr.top - origin.top}px;width:${cr.width}px;height:${cr.height}px`
  const timing = { duration: spec.open.ms, delay: spec.open.delay, easing: 'cubic-bezier(.45,.05,.35,1)' } as const
  card.style.visibility = ''
  run.animate(back, flipFrames(180), { ...timing, fill: 'both' }, () => back.remove())
  run.animate(card, flipFrames(0), { ...timing, fill: 'backwards' }, onOpen)
}

/** The card pops up from half size, a little past full size and back. */
function pop(run: Run, spec: CardSpec, card: HTMLElement, _origin: DOMRect, onOpen: () => void): void {
  card.style.visibility = ''
  const frames = [{ transform: 'scale(.5)', opacity: 0 }, { offset: 0.6, transform: 'scale(1.06)', opacity: 1 }, { transform: 'scale(1)', opacity: 1 }]
  run.animate(card, frames, { duration: spec.open.ms, delay: spec.open.delay, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'backwards' }, onOpen)
}

const OPENS = { flip, pop } as const

/**
 * The pair lifts off the board with a glow, spirals into the middle, meets in a burst of light, and the
 * card turns over or pops up (as `spec` says). Calls `onOpen` once the card is fully open.
 */
export function playFlight(parts: FlightParts, spec: CardSpec, tiles: readonly HTMLElement[], onOpen: () => void): Running {
  const run = new Run(parts.layer)
  const origin = parts.layer.getBoundingClientRect()
  const ar = parts.aim.getBoundingClientRect()
  const c = centre(ar, origin)
  const k = meetScale(ar.height, tiles[0]?.getBoundingClientRect().height || 1, spec.meet.share, spec.meet.min)
  parts.card.style.visibility = 'hidden'
  run.animate(parts.scrim, [{ opacity: 0 }, { opacity: 1 }], { duration: spec.scrimIn, fill: 'forwards' })
  tiles.forEach((tile, j) => flyTile(run, spec, tile, j, origin, c, k))
  run.later(spec.path.rise + spec.path.flight, () => {
    burst(run, spec, c)
    OPENS[spec.open.kind](run, spec, parts.card, origin, onOpen)
  })
  return {
    stop: () => {
      run.stop()
      parts.card.style.visibility = ''
    },
    pause: run.pause,
  }
}

/** Reduced motion: the scrim and card cross-fade in. */
export function playFade(parts: FlightParts, spec: CardSpec, onOpen: () => void): Running {
  const run = new Run(parts.layer)
  run.animate(parts.scrim, [{ opacity: 0 }, { opacity: 1 }], { duration: spec.fadeIn, fill: 'forwards' })
  run.animate(parts.card, [{ opacity: 0 }, { opacity: 1 }], { duration: spec.fadeIn, fill: 'backwards' }, onOpen)
  return run
}

/** The open card shrinks away (only fades with reduced motion) and the scrim clears; then `onClosed`. */
export function playClose(parts: FlightParts, spec: CardSpec, reduced: boolean, onClosed: () => void): Running {
  const run = new Run(parts.layer)
  const duration = reduced ? spec.close.reducedMs : spec.close.ms
  const card = reduced ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'scale(1)', opacity: 1 }, { transform: `scale(${spec.close.scale})`, opacity: 0 }]
  run.animate(parts.card, card, { duration, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' })
  run.animate(parts.scrim, [{ opacity: 1 }, { opacity: 0 }], { duration, fill: 'forwards' }, onClosed)
  return run
}

/** A tap skipped the card: everything freezes where it is and the whole overlay fades out over `ms`. */
export function playSkip(parts: FlightParts, ms: number, onClosed: () => void): Running {
  const run = new Run(parts.layer)
  run.animate(parts.overlay, [{ opacity: 1 }, { opacity: 0 }], { duration: ms, fill: 'forwards' }, onClosed)
  return run
}
