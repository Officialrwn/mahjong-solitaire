import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { CARD_KINDS, type CardKind, type CardSpec } from './cardKinds.ts'
import { playClose, playFade, playFlight, playSkip, type FlightParts, type Running } from './flightRun.ts'
import { usePageHidden } from './usePageHidden.ts'

interface Props {
  readonly kind: CardKind
  /** What a screen reader says for the card. */
  readonly label: string
  /** The matched tiles' ids: their faces fly into the card. */
  readonly ids: readonly number[]
  /** Only cross-fade (prefers-reduced-motion). */
  readonly reduced: boolean
  /** The card starts to leave (closing or skipped): the board can be played again. */
  readonly onLeave?: () => void
  readonly onClosed: () => void
  /** The card's face; the element marked `data-aim` is what the tiles fly at (else the whole card). */
  readonly children: ReactNode
}

type Phase = 'flying' | 'open' | 'closing' | 'skipping'

function useParts() {
  const overlay = useRef<HTMLDivElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  const scrim = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLButtonElement>(null)
  const parts = (): FlightParts | null => {
    const [o, l, s, c] = [overlay.current, layer.current, scrim.current, card.current]
    return o && l && s && c ? { overlay: o, layer: l, scrim: s, card: c, aim: c.querySelector<HTMLElement>('[data-aim]') ?? c } : null
  }
  return { overlay, layer, scrim, card, parts }
}

type Sizes = Readonly<Record<string, number>>
const sameSizes = (a: Sizes | null, b: Sizes) => a !== null && Object.keys(b).every((k) => a[k] === b[k])

/** The card's sizes for the screen, measured again when the screen turns or resizes (same object while unchanged). */
function useCardSizes(layer: RefObject<HTMLDivElement | null>, size: CardSpec['size']): Sizes | null {
  const [sizes, setSizes] = useState<Sizes | null>(null)
  useLayoutEffect(() => {
    const app = layer.current?.parentElement
    if (!app) return
    const measure = () => {
      const next = size(app.clientWidth, app.clientHeight)
      setSizes((prev) => (sameSizes(prev, next) ? prev : next))
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [layer, size])
  return sizes
}

/** Closes the open card after `ms` of it being seen: the hold pauses while the page is hidden. */
function useHold(open: boolean, ms: number, close: () => void) {
  const hidden = usePageHidden()
  const left = useRef(ms)
  const done = useRef(close)
  useLayoutEffect(() => {
    done.current = close
  })
  useEffect(() => {
    if (!open || hidden) return
    const start = performance.now()
    const timer = setTimeout(() => done.current(), left.current)
    return () => {
      clearTimeout(timer)
      left.current = Math.max(0, left.current - (performance.now() - start))
    }
  }, [open, hidden])
}

/**
 * A card over the whole game after a match (its kind's timing in CARD_KINDS): the matched pair flies in,
 * the card turns over or pops up, stays, then shrinks away. A family card closes sooner on a tap on the
 * open card, and nothing else can be tapped meanwhile; a tile card is skipped by a tap anywhere, and that
 * tap does nothing else. If the screen turns during the flight, the flight stops and the card fades in at
 * its new size.
 */
export function MatchCard({ kind, label, ids, reduced, onLeave, onClosed, children }: Props) {
  const spec = CARD_KINDS[kind]
  const { overlay, layer, scrim, card, parts } = useParts()
  const [phase, setPhase] = useState<Phase>('flying')
  const sizes = useCardSizes(layer, spec.size)
  const closed = useRef(onClosed)
  const left = useRef(onLeave)
  const run = useRef<Running | null>(null)
  useLayoutEffect(() => {
    closed.current = onClosed
    left.current = onLeave
  })
  useEffect(() => () => run.current?.stop(), [])
  useLayoutEffect(() => {
    for (const [k, v] of Object.entries(sizes ?? {})) overlay.current?.style.setProperty(k, `${v}px`)
  }, [overlay, sizes])
  useLayoutEffect(() => {
    const p = parts()
    if (sizes === null || !p || phase !== 'flying') return
    const open = () => setPhase('open')
    const turned = run.current !== null
    run.current?.stop()
    const tiles = reduced || turned ? [] : ids.flatMap((id) => [...document.querySelectorAll<HTMLElement>(`.tile[data-id="${id}"]`)])
    run.current = tiles.length > 0 ? playFlight(p, spec, tiles, open) : playFade(p, spec, open)
    // Runs when the card has its size, and again only if that size changes during the flight.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sizes])
  useHold(phase === 'open', reduced ? spec.reducedHold : spec.hold, () => setPhase('closing'))
  useEffect(() => {
    if (phase === 'open') {
      card.current?.focus({ preventScroll: true })
      return
    }
    const p = parts()
    if (phase === 'flying' || !p) return
    left.current?.()
    if (phase === 'skipping' && spec.skip !== null) {
      run.current?.pause()
      return playSkip(p, spec.skip, () => closed.current()).stop
    }
    return playClose(p, spec, reduced, () => closed.current()).stop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])
  const leaving = phase === 'closing' || phase === 'skipping'
  const skip = () => setPhase((p) => (p === 'flying' || p === 'open' ? 'skipping' : p))
  return (
    <div
      className="fx"
      ref={overlay}
      data-kind={kind}
      data-leaving={leaving || undefined}
      data-testid={`${kind}-card-layer`}
      onClick={spec.skip !== null ? skip : undefined}
    >
      <div className="fxscrim" ref={scrim} />
      <div className="fxstage">
        <button
          type="button"
          className="fcard"
          ref={card}
          data-testid={`${kind}-card`}
          data-phase={phase}
          aria-label={label}
          onClick={spec.skip === null ? () => phase === 'open' && setPhase('closing') : undefined}
        >
          {children}
        </button>
      </div>
      <div className="fxfly" ref={layer} />
    </div>
  )
}
