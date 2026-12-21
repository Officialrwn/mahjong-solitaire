import { useEffect, useId, useRef, type MouseEvent } from 'react'
import { useT, type StringKey } from '../i18n/index.ts'
import type { Clock } from './clock.ts'
import type { PersonView } from './familyView.ts'
import { PlayTime } from './PlayTime.tsx'
import { Portrait } from './Portrait.tsx'
import { SheetButton } from './SheetButton.tsx'

interface Props {
  readonly layoutName: StringKey
  readonly tiles: number
  readonly hintsUsed: number
  readonly undosUsed: number
  /** Play time, or null when the timer is off. */
  readonly clock: Clock | null
  readonly now: () => number
  /** Everyone whose card showed in this game. */
  readonly met: readonly PersonView[]
  readonly onAgain: () => void
  readonly onChoose: (e: MouseEvent<HTMLButtonElement>) => void
}

/** Shown on the table once the board is clear. No confetti. */
export function WinCard({ layoutName, tiles, hintsUsed, undosUsed, clock, now, met, onAgain, onChoose }: Props) {
  const t = useT()
  const titleId = useId()
  const again = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // Without scrolling: a long card opens at its top, the title in view.
    again.current?.querySelector('button')?.focus({ preventScroll: true })
  }, [])
  return (
    <div className="done">
      <section className={met.length > 0 ? 'card withmet' : 'card'} aria-labelledby={titleId} data-testid="win-card">
        <div className="wl">
          <h2 id={titleId}>{t('win')}</h2>
          <p className="sub">{t('winSub')}</p>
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
        <dl className="rcpt">
          <dt>{t('layout')}</dt>
          <dd>{`${t(layoutName)} · ${tiles}`}</dd>
          <dt>{t('matched')}</dt>
          <dd>{tiles / 2}</dd>
          <dt>{t('hintsUsed')}</dt>
          <dd>{hintsUsed}</dd>
          <dt>{t('undosUsed')}</dt>
          <dd>{undosUsed}</dd>
          {clock !== null && (
            <>
              <dt>{t('time')}</dt>
              <PlayTime clock={clock} now={now}>
                {(time) => <dd data-testid="win-time">{time}</dd>}
              </PlayTime>
            </>
          )}
        </dl>
        <div className="btnrow" ref={again}>
          <SheetButton kind="primary" label={t('playAgain')} onPress={onAgain} />
          <SheetButton label={t('chooseLayout')} onPress={onChoose} />
        </div>
      </section>
    </div>
  )
}
