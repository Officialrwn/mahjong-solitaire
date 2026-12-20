import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { useT } from '../i18n/index.ts'
import { boardView, type BoardInput } from './boardView.ts'
import { fitBoard, tileRect, type Area, type BoardGeometry } from './sizing.ts'
import type { GameEvent } from './gameReducer.ts'
import { Tile } from './Tile.tsx'

export const MATCH_MS = 240

interface Props {
  readonly game: BoardInput
  readonly event: GameEvent | null
  readonly seq: number
  /** Just-matched ids still playing their animation. */
  readonly leaving: readonly number[]
  /** Of those, the ones flying into a family card (hidden on the board). */
  readonly flown: readonly number[]
  readonly highlightFree: boolean
  readonly bigNumbers: boolean
  readonly onTap: (id: number) => void
  /** Shown over the table, such as the win card. */
  readonly children?: ReactNode
}

/** Measures its box and recomputes on resize or rotation. */
function useArea(): [RefObject<HTMLDivElement | null>, Area | null] {
  const ref = useRef<HTMLDivElement>(null)
  const [area, setArea] = useState<Area | null>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setArea({ width: el.clientWidth, height: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, area]
}

function boardStyle(g: BoardGeometry): CSSProperties & { '--s': string } {
  return { left: g.left, top: g.top, width: g.width, height: g.height, '--s': `${g.side}px` }
}

export function Board({ game, event, seq, leaving, flown, highlightFree, bigNumbers, onTap, children }: Props) {
  const t = useT()
  const [ref, area] = useArea()
  const geom = area && game.tiles.length > 0 ? fitBoard(game.tiles, area) : null
  const shakeId = event?.kind === 'blocked' ? event.id : null
  return (
    <div className="boardwrap" ref={ref}>
      {geom && (
        <div className="board" data-testid="board" style={boardStyle(geom)}>
          {boardView(game, leaving, flown).map((view, i) => (
            <Tile
              key={view.tile.id}
              view={view}
              rect={tileRect(geom, view.tile)}
              z={i + 1}
              highlightFree={highlightFree}
              bigNumbers={bigNumbers}
              shake={shakeId === view.tile.id ? (seq % 2 ? 'a' : 'b') : null}
              onTap={onTap}
              t={t}
            />
          ))}
        </div>
      )}
      {children}
    </div>
  )
}
