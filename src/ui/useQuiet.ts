import { useLayoutEffect, useRef, useState } from 'react'

export const QUIET_MS = 300

/**
 * True for QUIET_MS after `covered` turns off, so the board can ignore taps: the second tap of a double
 * tap on a sheet or win card button must not land on the tile under it.
 */
export function useQuiet(covered: boolean): boolean {
  const [quiet, setQuiet] = useState(false)
  const was = useRef(covered)
  useLayoutEffect(() => {
    const ended = was.current && !covered
    was.current = covered
    if (!ended) return
    setQuiet(true)
    const timer = setTimeout(() => setQuiet(false), QUIET_MS)
    return () => clearTimeout(timer)
  }, [covered])
  return quiet
}
