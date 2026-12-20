/**
 * The timer behind useQuiet: `set(covered)` on every change; `onQuiet(true)` when `covered` turns off,
 * then `onQuiet(false)` after `ms`, or at once when `covered` turns back on.
 */
export function quietGate(ms: number, onQuiet: (quiet: boolean) => void, covered: boolean) {
  let was = covered
  let timer: ReturnType<typeof setTimeout> | undefined
  const stop = () => clearTimeout(timer)
  return {
    set(now: boolean) {
      if (now === was) return
      was = now
      stop()
      onQuiet(!now)
      if (!now) timer = setTimeout(() => onQuiet(false), ms)
    },
    stop,
  }
}
