import { LAYOUTS, type LayoutId } from '../core/layouts.ts'
import { useT } from '../i18n/index.ts'
import { LAYOUT_TEXT } from './layoutText.ts'

const SHADES = ['#fffcf2', '#f0e6c8', '#e2d4a8', '#d4c28a', '#c6b06c']

/** A small top-down picture of a layout, upper layers shifted up-left (from the mockup). */
function Thumb({ layout }: { layout: LayoutId }) {
  const ps = LAYOUTS[layout]
  const maxX = Math.max(...ps.map((p) => p.x)) + 2
  const maxY = Math.max(...ps.map((p) => p.y)) + 2
  const sc = Math.min(60 / maxX, 44 / maxY)
  const sorted = [...ps].sort((a, b) => a.layer - b.layer)
  return (
    <svg className="thumb" viewBox="0 0 66 50" aria-hidden="true">
      {sorted.map((p, i) => (
        <rect
          key={i}
          x={3 + p.x * sc - p.layer * 1.2}
          y={3 + p.y * sc - p.layer * 1.2}
          width={2 * sc - 0.6}
          height={2 * sc - 0.6}
          rx={0.6}
          fill={SHADES[p.layer] ?? SHADES[0]}
          stroke="#8f8670"
          strokeWidth={0.5}
        />
      ))}
    </svg>
  )
}

interface Props {
  readonly layout: LayoutId
  readonly chosen: boolean
  readonly onPick: (layout: LayoutId) => void
}

export function LayoutOption({ layout, chosen, onPick }: Props) {
  const t = useT()
  const text = LAYOUT_TEXT[layout]
  return (
    <button
      type="button"
      role="radio"
      aria-checked={chosen}
      className={chosen ? 'opt on' : 'opt'}
      data-layout={layout}
      onClick={() => onPick(layout)}
    >
      <span className="radio" />
      <Thumb layout={layout} />
      <span>
        <b>{t(text.name)}</b>
        <small>{t(text.about)}</small>
        {text.note && <small className="note">{t(text.note)}</small>}
      </span>
    </button>
  )
}
