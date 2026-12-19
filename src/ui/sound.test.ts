import { describe, expect, it, vi } from 'vitest'
import { createSound } from './sound.ts'

/** A stand-in AudioContext: `resume` moves it to 'running' unless told to fail. */
function fakeContext(state: string, resumeFails = false) {
  const ctx = {
    state,
    resume: vi.fn(async () => {
      await Promise.resolve()
      if (resumeFails) throw new Error('not allowed')
      ctx.state = 'running'
    }),
  }
  return ctx
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('createSound', () => {
  it('makes the context once and resumes it from suspended', async () => {
    const ctx = fakeContext('suspended')
    const make = vi.fn(() => ctx)
    const sound = createSound(make, vi.fn())
    sound.unlock()
    sound.unlock()
    await settle()
    expect(make).toHaveBeenCalledTimes(1)
    expect(ctx.state).toBe('running')
  })

  it("resumes from iOS's interrupted state", async () => {
    const ctx = fakeContext('interrupted')
    const sound = createSound(() => ctx, vi.fn())
    sound.unlock()
    await settle()
    expect(ctx.resume).toHaveBeenCalled()
    expect(ctx.state).toBe('running')
  })

  it('does not resume a running context', () => {
    const ctx = fakeContext('running')
    createSound(() => ctx, vi.fn()).unlock()
    expect(ctx.resume).not.toHaveBeenCalled()
  })

  it('plays only while running', async () => {
    const ctx = fakeContext('suspended')
    const play = vi.fn()
    const sound = createSound(() => ctx, play)
    sound.click()
    sound.unlock()
    sound.click()
    expect(play).not.toHaveBeenCalled()
    await settle()
    sound.click()
    expect(play).toHaveBeenCalledExactlyOnceWith(ctx)
  })

  it('swallows a refused resume and tries again on the next unlock', async () => {
    const ctx = fakeContext('suspended', true)
    const sound = createSound(() => ctx, vi.fn())
    sound.unlock()
    await settle()
    sound.unlock()
    expect(ctx.resume).toHaveBeenCalledTimes(2)
  })

  it('stays silent without WebAudio or when the constructor throws', () => {
    const play = vi.fn()
    const none = createSound(() => null, play)
    none.unlock()
    none.click()
    const throwing = createSound(() => {
      throw new Error('no audio')
    }, play)
    expect(() => throwing.unlock()).not.toThrow()
    throwing.click()
    expect(play).not.toHaveBeenCalled()
  })
})
