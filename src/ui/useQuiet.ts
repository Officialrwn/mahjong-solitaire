import { useEffect, useLayoutEffect, useState } from 'react'
import { quietGate } from './quietGate.ts'

export const QUIET_MS = 300

/**
 * True for QUIET_MS after `covered` turns off, so the board can ignore taps: the second tap of a double
 * tap on a sheet or win card button must not land on the tile under it. Never true while `covered`.
 */
export function useQuiet(covered: boolean): boolean {
  const [quiet, setQuiet] = useState(false)
  const [gate] = useState(() => quietGate(QUIET_MS, setQuiet, covered))
  useLayoutEffect(() => gate.set(covered), [gate, covered])
  useEffect(() => gate.stop, [gate])
  return quiet && !covered
}

/** True for QUIET_MS after `key` changes: what is under the finger has just moved or been replaced. */
export function useQuietAfter(key: string): boolean {
  const [settled, setSettled] = useState(key)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(key), QUIET_MS)
    return () => clearTimeout(timer)
  }, [key])
  return settled !== key
}
