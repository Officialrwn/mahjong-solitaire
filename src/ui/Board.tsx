import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import type { Position } from '../core/layouts.ts'
import { useT } from '../i18n/index.ts'
import { boardView, tapTarget, type BoardInput } from './boardView.ts'
import { fitBoard, tileRect, type Area, type BoardGeometry } from './sizing.ts'
import { sideBySide } from './split.ts'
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

/** The screen is sideways: the same query as in app.css, where the buttons move to the right. */
const SIDEWAYS = '(orientation: landscape) and (max-height: 559px)'

interface BoardArea extends Area {
  readonly sideways: boolean
}

/** Measures its box, and whether the screen is sideways, again on every resize or rotation. */
function useArea(): [RefObject<HTMLDivElement | null>, BoardArea | null] {
  const ref = useRef<HTMLDivElement>(null)
  const [area, setArea] = useState<BoardArea | null>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setArea({ width: el.clientWidth, height: el.clientHeight, sideways: window.matchMedia(SIDEWAYS).matches })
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
  const place = area?.sideways ? sideBySide(game.tiles) : (p: Position) => p
  const geom = area && game.tiles.length > 0 ? fitBoard(game.tiles.map(place), area) : null
  const shakeId = event?.kind === 'blocked' ? event.id : null
  return (
    <div className="boardwrap" ref={ref}>
      {geom && (
        <div className="board" data-testid="board" style={boardStyle(geom)}>
          {boardView(game, leaving, flown).map((view, i) => (
            <Tile
              key={view.tile.id}
              view={view}
              rect={tileRect(geom, place(view.tile))}
              z={i + 1}
              highlightFree={highlightFree}
              bigNumbers={bigNumbers}
              shake={shakeId === view.tile.id ? (seq % 2 ? 'a' : 'b') : null}
              onTap={(id, onScreen) => onTap(tapTarget(game.tiles, id, onScreen))}
              t={t}
            />
          ))}
        </div>
      )}
      {children}
    </div>
  )
}
