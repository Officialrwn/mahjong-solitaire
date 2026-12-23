import { useEffect, useId, useRef } from 'react'
import type { GameState } from '../core/game.ts'
import type { Progress } from '../core/progress.ts'
import { useT } from '../i18n/index.ts'
import type { Clock } from './clock.ts'
import type { PersonView } from './familyView.ts'
import { LevelResult } from './LevelResult.tsx'
import { Portrait } from './Portrait.tsx'
import { Receipt } from './Receipt.tsx'
import { SheetButton } from './SheetButton.tsx'

interface Props {
  readonly game: GameState
  /** Every level's best stars, this win included. */
  readonly progress: Progress
  /** Play time, or null when the timer is off. */
  readonly clock: Clock | null
  readonly now: () => number
  /** Everyone whose card showed in this game. */
  readonly met: readonly PersonView[]
  /** Starts the level after this one. */
  readonly onNext: (level: number) => void
  readonly onMap: () => void
}

/** Shown on the table once the board is clear: a level's stars, or the counts of a game outside the levels. No confetti. */
export function WinCard({ game, progress, clock, now, met, onNext, onMap }: Props) {
  const t = useT()
  const titleId = useId()
  const buttons = useRef<HTMLDivElement>(null)
  const { level } = game
  useEffect(() => {
    // Without scrolling: a long card opens at its top, the title in view.
    buttons.current?.querySelector('button')?.focus({ preventScroll: true })
  }, [])
  return (
    <div className="done">
      <section className={met.length > 0 ? 'card withmet' : 'card'} aria-labelledby={titleId} data-testid="win-card">
        <div className="cardbody">
          <div className="wl">
            <h2 id={titleId}>{t('win')}</h2>
            <p className="sub">{level === null ? t('winSub') : t('levelClear', { n: level })}</p>
            {met.length > 0 && (
              <>
                <p className="met">{t('met')}</p>
                <ul className="metrow" data-testid="win-met">
                  {met.map((p) => (
                    <li key={p.id}>
                      <Portrait className="mpic" name={p.name} photo={p.photo} />
                      <span className="mname">{p.name}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          {level === null ? <Receipt game={game} clock={clock} now={now} /> : <LevelResult game={game} progress={progress} />}
        </div>
        <div className="btnrow" ref={buttons}>
          {level !== null && <SheetButton kind="primary" label={t('nextLevel')} onPress={() => onNext(level + 1)} />}
          <SheetButton kind={level === null ? 'primary' : 'quiet'} label={t('map')} onPress={onMap} />
        </div>
      </section>
    </div>
  )
}
