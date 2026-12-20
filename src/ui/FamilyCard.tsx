import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { HOLD_MS, pictureSize } from './flight.ts'
import { playClose, playFade, playFlight, type FlightParts } from './flightRun.ts'
import { Portrait } from './Portrait.tsx'
import { usePageHidden } from './usePageHidden.ts'

/** What the card shows. */
export interface CardFace {
  readonly name: string
  readonly relation: string
  readonly photo: string | null
}

interface Props {
  readonly face: CardFace
  /** The matched tiles' ids: their faces fly into the card. */
  readonly ids: readonly number[]
  /** Only cross-fade (prefers-reduced-motion). */
  readonly reduced: boolean
  readonly onClosed: () => void
}

type Phase = 'flying' | 'open' | 'closing'

/** "Cháu nội, con của Minh" on two lines, as on the mockup's card. */
const relationLines = (text: string) => {
  const at = text.indexOf(', ')
  return at < 0 ? [text] : [text.slice(0, at + 1), text.slice(at + 2)]
}

function useParts() {
  const layer = useRef<HTMLDivElement>(null)
  const scrim = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLButtonElement>(null)
  const parts = (): FlightParts | null =>
    layer.current && scrim.current && card.current ? { layer: layer.current, scrim: scrim.current, card: card.current } : null
  return { layer, scrim, card, parts }
}

/** The card's picture size for the screen, measured again when the screen turns or resizes. */
function usePictureSize(layer: RefObject<HTMLDivElement | null>): number | null {
  const [size, setSize] = useState<number | null>(null)
  useLayoutEffect(() => {
    const app = layer.current?.parentElement
    if (!app) return
    const measure = () => setSize(pictureSize(app.clientWidth, app.clientHeight))
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [layer])
  return size
}

/** Closes the open card after HOLD_MS of it being seen: the hold pauses while the page is hidden. */
function useHold(open: boolean, close: () => void) {
  const hidden = usePageHidden()
  const left = useRef(HOLD_MS)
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
 * A family member's card over the whole game: the matched pair flies in and the card turns over, stays
 * HOLD_MS, then shrinks away. A tap on the open card closes it sooner; nothing else can be tapped meanwhile.
 * If the screen turns during the flight, the flight stops and the card fades in at its new size.
 */
export function FamilyCard({ face, ids, reduced, onClosed }: Props) {
  const { layer, scrim, card, parts } = useParts()
  const [phase, setPhase] = useState<Phase>('flying')
  const size = usePictureSize(layer)
  const closed = useRef(onClosed)
  const run = useRef<(() => void) | null>(null)
  useLayoutEffect(() => {
    closed.current = onClosed
  })
  useEffect(() => () => run.current?.(), [])
  useLayoutEffect(() => {
    const p = parts()
    if (size === null || !p || phase !== 'flying') return
    const open = () => setPhase('open')
    const turned = run.current !== null
    run.current?.()
    const tiles = reduced || turned ? [] : ids.flatMap((id) => [...document.querySelectorAll<HTMLElement>(`.tile[data-id="${id}"]`)])
    run.current = tiles.length > 0 ? playFlight(p, tiles, open) : playFade(p, open)
    // Runs when the card has its size, and again only if that size changes during the flight.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size])
  useHold(phase === 'open', () => setPhase('closing'))
  useEffect(() => {
    if (phase === 'open') {
      card.current?.focus({ preventScroll: true })
      return
    }
    const p = parts()
    if (phase === 'closing' && p) return playClose(p, reduced, () => closed.current())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])
  const style: (CSSProperties & { '--pw': string }) | undefined = size === null ? undefined : { '--pw': `${size}px` }
  return (
    <div className="fx" style={style} data-testid="family-card-layer">
      <div className="fxscrim" ref={scrim} />
      <div className="fxstage">
        <button
          type="button"
          className="fcard"
          ref={card}
          data-testid="family-card"
          data-phase={phase}
          aria-label={face.relation ? `${face.name}, ${face.relation}` : face.name}
          onClick={() => phase === 'open' && setPhase('closing')}
        >
          <span className="fname">{face.name}</span>
          {face.relation && (
            <span className="frel">
              {relationLines(face.relation).map((line) => (
                <span key={line}>{line}</span>
              ))}
            </span>
          )}
          <Portrait className="fpic" name={face.name} photo={face.photo} />
        </button>
      </div>
      <div className="fxfly" ref={layer} />
    </div>
  )
}
