import { describe, expect, it } from 'vitest'
import { formatClock, readClock, resumeClock, startClock, stopClock, syncClock } from './clock.ts'

describe('clock', () => {
  it('formats m:ss, rounding down and counting minutes past an hour', () => {
    expect(formatClock(0)).toBe('0:00')
    expect(formatClock(999)).toBe('0:00')
    expect(formatClock(61_500)).toBe('1:01')
    expect(formatClock(3_725_000)).toBe('62:05')
    expect(formatClock(-5)).toBe('0:00')
  })

  it('counts while running and holds when stopped', () => {
    const c = startClock(1000)
    expect(readClock(c, 4000)).toBe(3000)
    const stopped = stopClock(c, 5000)
    expect(readClock(stopped, 99_000)).toBe(4000)
    expect(stopClock(stopped, 99_000)).toBe(stopped)
    expect(readClock(resumeClock(stopped, 10_000), 12_000)).toBe(6000)
  })

  it('never counts backwards if the wall clock steps back', () => {
    expect(readClock(startClock(5000), 1000)).toBe(0)
  })

  it('stops on a win and resumes when an undo brings the game back', () => {
    const won = syncClock(startClock(0), true, 7000)
    expect(won.since).toBeNull()
    const back = syncClock(won, false, 20_000)
    expect(readClock(back, 21_000)).toBe(8000)
    const running = startClock(0)
    expect(syncClock(running, false, 5)).toBe(running)
  })

  it('banks time across pauses and counts none while stopped', () => {
    let c = startClock(0)
    c = syncClock(c, true, 2000)
    c = syncClock(c, true, 50_000)
    c = syncClock(c, false, 50_000)
    expect(readClock(c, 51_000)).toBe(3000)
  })
})
