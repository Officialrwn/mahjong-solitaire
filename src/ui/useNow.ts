import { useEffect, useState } from 'react'

/** The time from `now`, refreshed every `ms` while `active` (and right away when it turns on). */
export function useNow(active: boolean, now: () => number, ms = 500): number {
  const [time, setTime] = useState(now)
  useEffect(() => {
    if (!active) return
    const tick = () => setTime(now())
    const first = setTimeout(tick, 0)
    const timer = setInterval(tick, ms)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [active, now, ms])
  return time
}
