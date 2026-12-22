import type { CSSProperties, MouseEvent } from 'react'
import type { TileView } from './boardView.ts'
import type { TileRect } from './sizing.ts'
import { TileFace } from './TileFace.tsx'
import { faceName } from './faceText.ts'
import type { Translate } from '../i18n/index.ts'

interface Props {
  readonly view: TileView
  readonly rect: TileRect
  readonly z: number
  readonly highlightFree: boolean
  readonly bigNumbers: boolean
  /** Shake animation to play: 'a' or 'b' alternate so a second blocked tap restarts it; null for none. */
  readonly shake: 'a' | 'b' | null
  /** `onScreen`: tapped where this tile shows, not reached by keyboard or screen reader. */
  readonly onTap: (id: number, onScreen: boolean) => void
  readonly t: Translate
}

/**
 * Whether a click landed where the tile shows. The keyboard and screen readers click the middle of the
 * tile (or no place at all), which for a lower tile is under the tiles on top. A click's place can be
 * rounded to whole pixels, back onto the face, so the next pixel counts too.
 */
const landedOn = ({ currentTarget, clientX, clientY }: MouseEvent<HTMLElement>) =>
  [0, 1].some((d) => currentTarget.contains(document.elementFromPoint(clientX + d, clientY + d)))

export function Tile({ view, rect, z, highlightFree, bigNumbers, shake, onTap, t }: Props) {
  const { tile } = view
  const cls = [
    'tile',
    highlightFree && !view.free && !view.going ? 'blk' : '',
    view.selected ? 'sel' : '',
    view.hint ? 'hint' : '',
    view.going ? 'going' : '',
    view.flown ? 'flown' : '',
    shake ? `shake-${shake}` : '',
  ]
  const style: CSSProperties = { left: rect.left, top: rect.top, width: rect.width, height: rect.height, zIndex: z }
  return (
    <button
      type="button"
      className={cls.filter(Boolean).join(' ')}
      style={style}
      data-id={tile.id}
      data-free={view.free}
      aria-label={faceName(tile.face, t)}
      aria-pressed={view.selected}
      disabled={view.going}
      onClick={(e) => onTap(tile.id, landedOn(e))}
    >
      <span className="f">
        <TileFace face={tile.face} bigNumbers={bigNumbers} t={t} />
      </span>
    </button>
  )
}
