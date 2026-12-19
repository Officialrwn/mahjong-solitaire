/** The soft two-note match click (WebAudio, no files): [frequency Hz, start delay s]. */
const NOTES: readonly (readonly [number, number])[] = [
  [660, 0],
  [880, 0.07],
]
const PEAK = 0.07
const DECAY = 0.16

export interface Sound {
  /** Call from taps (pointerup and click too: iOS doesn't count a touch pointerdown as a gesture). */
  unlock(): void
  click(): void
}

/** The parts of an AudioContext the unlock needs. iOS also reports 'interrupted' (after a call or Siri). */
export interface Resumable {
  readonly state: string
  resume(): Promise<void>
}

/**
 * Sound through a context made on the first unlock. `makeContext` returns null where there is no
 * WebAudio; `play` makes the click on a running context.
 */
export function createSound<C extends Resumable>(makeContext: () => C | null, play: (ctx: C) => void): Sound {
  let ctx: C | null = null
  return {
    unlock() {
      try {
        ctx ??= makeContext()
        if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') void ctx.resume().catch(() => undefined)
      } catch {
        ctx = null
      }
    },
    click() {
      if (ctx?.state === 'running') play(ctx)
    },
  }
}

/** The soft two-note match click. */
export function playClick(ctx: AudioContext): void {
  const now = ctx.currentTime
  for (const [freq, delay] of NOTES) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const t0 = now + delay
    osc.type = 'sine'
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0, t0)
    gain.gain.linearRampToValueAtTime(PEAK, t0 + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + DECAY)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t0)
    osc.stop(t0 + DECAY + 0.02)
  }
}

export const browserAudio = (): AudioContext | null =>
  typeof AudioContext === 'undefined' ? null : new AudioContext()
