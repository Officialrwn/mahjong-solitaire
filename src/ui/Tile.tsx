import type { CSSProperties } from 'react'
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
  readonly onTap: (id: number) => void
  readonly t: Translate
}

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
      onClick={() => onTap(tile.id)}
    >
      <span className="f">
        <TileFace face={tile.face} bigNumbers={bigNumbers} t={t} />
      </span>
    </button>
  )
}
