/** Play time: `base` ms banked, plus the time since `since` while running (null when stopped). */
export interface Clock {
  readonly base: number
  readonly since: number | null
}

export const startClock = (now: number): Clock => ({ base: 0, since: now })

export const readClock = (c: Clock, now: number): number => c.base + (c.since === null ? 0 : Math.max(0, now - c.since))

export const stopClock = (c: Clock, now: number): Clock => (c.since === null ? c : { base: readClock(c, now), since: null })

export const resumeClock = (c: Clock, now: number): Clock => (c.since === null ? { base: c.base, since: now } : c)

/** Holds the clock while `stop` (the board is clear, a sheet is open, the page is hidden), else runs it. */
export const syncClock = (c: Clock, stop: boolean, now: number): Clock => (stop ? stopClock(c, now) : resumeClock(c, now))

/** Elapsed time as m:ss (minutes keep counting past 59). */
export function formatClock(ms: number): string {
  const total = Math.floor(Math.max(0, ms) / 1000)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}
