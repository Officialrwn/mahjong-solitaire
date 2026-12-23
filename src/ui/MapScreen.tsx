import { useLayoutEffect, useMemo, useRef, type MouseEvent, type ReactNode, type RefObject } from 'react'
import { chapterOf } from '../core/levels.ts'
import { currentLevel, MAX_STARS, starsSoFar, type Progress } from '../core/progress.ts'
import { useT, type Translate } from '../i18n/index.ts'
import { boardName } from './layoutText.ts'
import { mapView, PATH_WIDTH, type MapNode } from './mapView.ts'
import { Star } from './Star.tsx'
import { ToolButton } from './ToolButton.tsx'

interface Props {
  readonly progress: Progress
  /** Out of reach while a sheet is open. */
  readonly inert: boolean
  /** Just opened: a second tap of a double tap must not start a level. */
  readonly quiet: boolean
  /** What the large button says: the level to play, or the game to go on with. */
  readonly playLabel: string
  readonly onPlay: () => void
  readonly onLevel: (level: number) => void
  readonly onMenu: (e: MouseEvent<HTMLButtonElement>) => void
  /** Over the header: the new-version notice. */
  readonly children?: ReactNode
}

function nodeName({ level, state, stars, hard }: MapNode, t: Translate): string {
  const about = state === 'locked' ? t('locked') : stars > 0 ? t('stars', { n: stars }) : t('ready')
  return [t('level', { n: level }), ...(hard ? [t('hard')] : []), about].join(', ')
}

function LevelNode({ node, onLevel }: { node: MapNode; onLevel: (level: number) => void }) {
  const t = useT()
  const { level, state, stars, hard } = node
  return (
    <button
      type="button"
      className={['node', state, hard ? 'hard' : ''].join(' ').trim()}
      style={{ left: node.x, top: node.y }}
      data-level={level}
      aria-label={nodeName(node, t)}
      aria-current={state === 'now' ? 'step' : undefined}
      disabled={state === 'locked'}
      onClick={() => onLevel(level)}
    >
      <b>{level}</b>
      {stars > 0 && (
        <span className="stars">
          {Array.from({ length: MAX_STARS }, (_, i) => (
            <Star key={i} on={i < stars} size={19} />
          ))}
        </span>
      )}
      {hard && stars === 0 && <i>{t('hard')}</i>}
    </button>
  )
}

/** Opens scrolled to the level at `y`, and keeps the middle in place when the space around it changes. */
function useScrollTo(y: number): RefObject<HTMLDivElement | null> {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    let height = el.clientHeight
    el.scrollTop = y - height / 2
    const observer = new ResizeObserver(() => {
      el.scrollTop += (height - el.clientHeight) / 2
      height = el.clientHeight
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [y])
  return ref
}

/** The levels on a winding path, from the bottom up. */
export function MapScreen({ progress, inert, quiet, playLabel, onPlay, onLevel, onMenu, children }: Props) {
  const t = useT()
  const view = useMemo(() => mapView(progress), [progress])
  const current = currentLevel(progress)
  const scroller = useScrollTo(view.nodes[current - 1]?.y ?? 0)
  const stars = { n: starsSoFar(progress), total: view.nodes.length * MAX_STARS }
  return (
    <>
      <main className={quiet ? 'main map quiet' : 'main map'} inert={inert} data-testid="map">
        <header className="maphead">
          <h1>{t(boardName(chapterOf(current).layout))}</h1>
          <span data-testid="map-stars">
            <Star on size={20} />
            <span aria-hidden="true">{t('starsCount', stars)}</span>
            <span className="sr-only">{t('starsAll', stars)}</span>
          </span>
          {children}
        </header>
        <div className="mapscroll" ref={scroller}>
          <div className="mappath" style={{ width: PATH_WIDTH, height: view.height }}>
            <svg className="trail" width={PATH_WIDTH} height={view.height} aria-hidden="true">
              <path d={view.trail} />
              <path className="walked" d={view.walked} />
            </svg>
            {view.chapters.map((c) => (
              <h2 key={c.from} className="chap" style={{ top: c.y }}>
                {t('chapter', { from: c.from, to: c.to, board: t(boardName(c.layout)) })}
              </h2>
            ))}
            {view.nodes.map((node) => (
              <LevelNode key={node.level} node={node} onLevel={onLevel} />
            ))}
          </div>
        </div>
      </main>
      <nav className={quiet ? 'mapfoot quiet' : 'mapfoot'} aria-label={t('controls')} inert={inert}>
        <button type="button" className="btn play" onClick={onPlay}>
          {playLabel}
        </button>
        <ToolButton label={t('menu')} onPress={onMenu} />
      </nav>
    </>
  )
}
