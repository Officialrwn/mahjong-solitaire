import { describe, expect, it } from 'vitest'
import { NO_NOTICE, NOTICE_SECONDS, noticeReducer, type Notice, type NoticeAction } from './notice.ts'

const run = (types: readonly NoticeAction['type'][], from: Notice = NO_NOTICE) => types.reduce((n, type) => noticeReducer(n, { type }), from)
const ticks = (n: number) => Array.from({ length: n }, () => 'tick' as const)

describe('the new-version notice', () => {
  it('counts down from 60 and is due at zero, still showing', () => {
    expect(run(['ready'])).toEqual({ phase: 'counting', left: 60, bar: true })
    expect(run(['ready', ...ticks(59)])).toEqual({ phase: 'counting', left: 1, bar: true })
    expect(run(['ready', ...ticks(NOTICE_SECONDS)])).toEqual({ phase: 'due', left: 0, bar: true })
    expect(run(['ready', ...ticks(80)]).phase).toBe('due')
  })

  it('Restart now is due at once, and a failed switch takes the bar away', () => {
    const due = run(['ready', 'tick', 'restart'])
    expect(due.phase).toBe('due')
    expect(run(['switching', 'failed'], due)).toEqual(NO_NOTICE)
  })

  it('a second new version during the countdown or the switch changes nothing', () => {
    const counting = run(['ready', ...ticks(20)])
    expect(run(['ready', 'taken'], counting)).toBe(counting)
    const switching = run(['restart', 'switching'], counting)
    expect(run(['ready', 'taken', 'tick', 'later', 'restart'], switching)).toBe(switching)
  })

  it('Later hides it until the game is over; a further version brings it back', () => {
    const later = run(['ready', ...ticks(5), 'later'])
    expect(later).toMatchObject({ phase: 'later', bar: false })
    expect(run(['tick', 'taken', 'returned', 'restart'], later)).toBe(later)
    expect(run(['gameOver'], later)).toMatchObject({ phase: 'due', bar: false })
    expect(run(['ready'], later)).toEqual(run(['ready']))
  })

  it('the end of a game restarts nothing without a Later', () => {
    expect(run(['gameOver'])).toBe(NO_NOTICE)
    expect(run(['ready', 'gameOver']).phase).toBe('counting')
  })

  it('leaves at least 10 seconds when the page comes back', () => {
    expect(run(['ready', ...ticks(58), 'returned']).left).toBe(10)
    expect(run(['ready', ...ticks(5), 'returned']).left).toBe(55)
  })

  it('at launch it starts without a bar', () => {
    expect(run(['atLaunch'])).toMatchObject({ phase: 'due', bar: false })
    expect(run(['atLaunch', 'switching', 'failed'])).toEqual(NO_NOTICE)
  })
  it('at launch, once the player has touched the game, it becomes the ordinary notice', () => {
    expect(run(['atLaunch', 'touched'])).toEqual({ phase: 'counting', left: 60, bar: true })
    const switching = run(['atLaunch', 'switching'])
    expect(run(['touched'], switching)).toBe(switching)
    const due = run(['ready', 'restart'])
    expect(run(['touched'], due)).toBe(due)
    const afterGame = run(['ready', 'later', 'gameOver'])
    expect(run(['touched'], afterGame)).toBe(afterGame)
  })
})
