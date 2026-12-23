import { useEffect, useLayoutEffect, useRef } from 'react'
import { PAUSE_MS, shieldAt } from './tapShield.ts'

/** Everything that can be tapped but the tiles: those have their own, shorter quiet time (useQuiet), so no move is lost. */
const PARTS = '.tools, .mapfoot, .main.map, .line, .done'

const partsNow = () => {
  const scrim = document.querySelector('.scrim')
  return (scrim ? [scrim] : [...document.querySelectorAll(PARTS)]).map((el) => el.getBoundingClientRect())
}

/** The button of the last tap is still there to tap, such as Undo under the win card it takes away. */
const stays = (el: Element) => el.closest('button') !== null && el.isConnected && !el.closest('[inert]')

/**
 * When a view or a sheet (`screen`) takes the place of another, lies unseen over the spot of the last tap until
 * the taps there pause: the second tap of a double tap, or a run of taps, must not press what has just come up
 * under the finger. Taps elsewhere, the keyboard and screen readers go on at once.
 */
export function TapShield({ screen }: { screen: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const last = useRef<{ x: number; y: number; on: Element } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const liftLater = () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => ref.current?.setAttribute('hidden', ''), PAUSE_MS)
  }
  useEffect(() => {
    const onDown = ({ clientX, clientY, target }: PointerEvent) => {
      if (target instanceof Element && target !== ref.current) last.current = { x: clientX, y: clientY, on: target }
    }
    window.addEventListener('pointerdown', onDown, true)
    return () => {
      window.removeEventListener('pointerdown', onDown, true)
      clearTimeout(timer.current)
    }
  }, [])
  useLayoutEffect(() => {
    const el = ref.current
    const tap = last.current
    const at = tap && !stays(tap.on) ? shieldAt(tap, partsNow()) : null
    if (!el) return
    el.hidden = at === null
    if (!at) return
    Object.assign(el.style, { left: `${at.left}px`, top: `${at.top}px`, width: `${at.right - at.left}px`, height: `${at.bottom - at.top}px` })
    liftLater()
  }, [screen])
  return <div ref={ref} className="tapshield" aria-hidden="true" hidden onPointerDown={liftLater} />
}
