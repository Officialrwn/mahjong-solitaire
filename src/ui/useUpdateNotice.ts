import { useEffect, useReducer, useRef } from 'react'
import type { Updates } from '../updates.ts'
import { NO_NOTICE, noticeReducer } from './notice.ts'

/** A new version that is ready this soon after a launch nobody has touched yet starts without the notice. */
const LAUNCH_MS = 10_000
const LOOK_MS = 100
/** A tap counts as being handled this long after the finger lifts, and at most this long while it is down. */
const TAP_MS = 300
const PRESS_MS = 2_000

/** Until when the last tap is being handled, and whether there was one (or a key) at all. */
function useTaps() {
  const taps = useRef({ any: false, until: 0 })
  useEffect(() => {
    const mark = (ms: number) => () => {
      taps.current = { any: true, until: performance.now() + ms }
    }
    const heard = [['pointerdown', mark(PRESS_MS)], ['pointerup', mark(TAP_MS)], ['pointercancel', mark(TAP_MS)], ['keydown', mark(TAP_MS)]] as const
    for (const [type, on] of heard) window.addEventListener(type, on, true)
    return () => {
      for (const [type, on] of heard) window.removeEventListener(type, on, true)
    }
  }, [])
  return taps
}

interface Moment {
  readonly updates: Updates
  /** The page has just restarted itself: a version ready now gets the notice, so it can't go round in circles. */
  readonly restarted: boolean
  readonly hidden: boolean
  /** Another sheet or a family card covers the notice: the countdown waits. */
  readonly covered: boolean
  /** A match is still playing its animation or card. */
  readonly animating: boolean
  /** Saves what is needed to go on after the restart; false when that fails, and then there is no restart. */
  readonly save: () => boolean
  /** Takes back the view noted by `save`: there was no restart. */
  readonly forget: () => void
}

/** Looks for new versions, counts down to the restart, and restarts at a quiet moment. */
export function useUpdateNotice({ updates, restarted, hidden, covered, animating, save, forget }: Moment) {
  const [notice, send] = useReducer(noticeReducer, NO_NOTICE)
  const { phase, launch } = notice
  const taps = useTaps()
  const latest = useRef({ animating, save, forget })
  useEffect(() => {
    latest.current = { animating, save, forget }
  })
  useEffect(() => {
    const untouched = () => !restarted && !taps.current.any && performance.now() < LAUNCH_MS
    return updates.listen((event) => send({ type: event === 'ready' && untouched() ? 'atLaunch' : event }))
  }, [updates, restarted, taps])
  useEffect(() => {
    if (!hidden) send({ type: 'returned' })
  }, [hidden])
  useEffect(() => {
    if (phase !== 'counting' || hidden || covered) return
    const timer = setInterval(() => send({ type: 'tick' }), 1000)
    return () => clearInterval(timer)
  }, [phase, hidden, covered])
  useEffect(() => {
    if (phase !== 'due' || hidden) return
    const timer = setInterval(() => {
      if (launch && taps.current.any) return send({ type: 'touched' })
      if (!latest.current.animating && performance.now() >= taps.current.until) send({ type: 'switching' })
    }, LOOK_MS)
    return () => clearInterval(timer)
  }, [phase, launch, hidden, taps])
  useEffect(() => {
    if (phase !== 'switching') return
    const over = latest.current.save() ? updates.switchOver() : Promise.resolve(false)
    void over.then((ok) => {
      if (ok) return
      latest.current.forget()
      send({ type: 'failed' })
    })
  }, [phase, updates])
  return { notice, send }
}
