import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { quietGate } from './quietGate.ts'

describe('quietGate', () => {
  let quiet = false
  const make = (covered: boolean) => quietGate(300, (q) => (quiet = q), covered)
  beforeEach(() => {
    quiet = false
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  it('is quiet for 300 ms after covered turns off', () => {
    const gate = make(true)
    gate.set(false)
    expect(quiet).toBe(true)
    vi.advanceTimersByTime(200)
    gate.set(false)
    vi.advanceTimersByTime(99)
    expect(quiet).toBe(true)
    vi.advanceTimersByTime(1)
    expect(quiet).toBe(false)
  })

  it('turns quiet off when covered turns back on inside the window, and stays off', () => {
    const gate = make(true)
    gate.set(false)
    vi.advanceTimersByTime(100)
    gate.set(true)
    expect(quiet).toBe(false)
    vi.advanceTimersByTime(1000)
    expect(quiet).toBe(false)
  })

  it('starts a fresh window on each true → false', () => {
    const gate = make(true)
    gate.set(false)
    vi.advanceTimersByTime(200)
    gate.set(true)
    gate.set(false)
    vi.advanceTimersByTime(200)
    expect(quiet).toBe(true)
    vi.advanceTimersByTime(100)
    expect(quiet).toBe(false)
  })

  it('is never quiet when covered starts off or stays on', () => {
    const gate = make(false)
    gate.set(false)
    gate.set(true)
    gate.set(true)
    expect(quiet).toBe(false)
  })
})
