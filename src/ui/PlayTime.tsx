import type { ReactNode } from 'react'
import { formatClock, readClock, type Clock } from './clock.ts'
import { useNow } from './useNow.ts'

interface Props {
  readonly clock: Clock
  /** Wall clock in ms. */
  readonly now: () => number
  /** Renders the time (m:ss); only this re-renders on each tick. */
  readonly children: (time: string) => ReactNode
}

export function PlayTime({ clock, now, children }: Props) {
  const tick = useNow(clock.since !== null, now)
  return children(formatClock(readClock(clock, tick)))
}
