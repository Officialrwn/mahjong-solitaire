import { LAYOUTS, type LayoutId } from '../core/layouts.ts'
import { useT } from '../i18n/index.ts'
import { LAYOUT_TEXT } from './layoutText.ts'

const SHADES = ['#fffcf2', '#f0e6c8', '#e2d4a8', '#d4c28a', '#c6b06c']

const LAYER_STEP = 1

/** A small top-down picture of a layout with 3:4 tiles, upper layers lighter to darker and shifted up-left. */
function Thumb({ layout }: { layout: LayoutId }) {
  const ps = LAYOUTS[layout]
  const cols = Math.max(...ps.map((p) => p.x)) / 2 + 1
  const rows = Math.max(...ps.map((p) => p.y)) / 2 + 1
  const lift = Math.max(...ps.map((p) => p.layer)) * LAYER_STEP
  const w = Math.min((60 - lift) / cols, ((46 - lift) / rows) * 0.75)
  const h = w / 0.75
  const left = (66 - cols * w + lift) / 2
  const top = (50 - rows * h + lift) / 2
  const sorted = [...ps].sort((a, b) => a.layer - b.layer)
  return (
    <svg className="thumb" viewBox="0 0 66 50" aria-hidden="true">
      {sorted.map((p, i) => (
        <rect
          key={i}
          x={left + (p.x / 2) * w - p.layer * LAYER_STEP}
          y={top + (p.y / 2) * h - p.layer * LAYER_STEP}
          width={w - 0.6}
          height={h - 0.6}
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
      </span>
    </button>
  )
}
