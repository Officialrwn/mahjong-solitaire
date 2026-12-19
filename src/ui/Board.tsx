import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { boardView, type BoardInput } from './boardView.ts'
import { fitBoard, tileRect, type Area, type BoardGeometry } from './sizing.ts'
import type { GameEvent } from './gameReducer.ts'
import { Tile } from './Tile.tsx'

export const MATCH_MS = 240

interface Props {
  readonly game: BoardInput
  readonly event: GameEvent | null
  readonly seq: number
  readonly highlightFree: boolean
  readonly bigNumbers: boolean
  readonly onTap: (id: number) => void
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

/** Ids of the last matched pair while their animation plays. */
function useLeaving(event: GameEvent | null, seq: number): readonly number[] {
  const [doneSeq, setDoneSeq] = useState(0)
  useEffect(() => {
    if (event?.kind !== 'matched') return
    const timer = setTimeout(() => setDoneSeq(seq), MATCH_MS)
    return () => clearTimeout(timer)
  }, [event, seq])
  return event?.kind === 'matched' && doneSeq !== seq ? event.ids : []
}

function boardStyle(g: BoardGeometry): CSSProperties & { '--s': string } {
  return { left: g.left, top: g.top, width: g.width, height: g.height, '--s': `${g.side}px` }
}

export function Board({ game, event, seq, highlightFree, bigNumbers, onTap }: Props) {
  const [ref, area] = useArea()
  const leaving = useLeaving(event, seq)
  const geom = area && game.tiles.length > 0 ? fitBoard(game.tiles, area) : null
  const shakeId = event?.kind === 'blocked' ? event.id : null
  return (
    <div className="boardwrap" ref={ref}>
      {geom && (
        <div className="board" data-testid="board" style={boardStyle(geom)}>
          {boardView(game, leaving).map((view, i) => (
            <Tile
              key={view.tile.id}
              view={view}
              rect={tileRect(geom, view.tile)}
              z={i + 1}
              highlightFree={highlightFree}
              bigNumbers={bigNumbers}
              shake={shakeId === view.tile.id ? (seq % 2 ? 'a' : 'b') : null}
              onTap={onTap}
            />
          ))}
        </div>
      )}
    </div>
  )
}
