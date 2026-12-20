import { useEffect, useId, useRef, type MouseEvent } from 'react'
import { useT, type StringKey } from '../i18n/index.ts'
import type { Clock } from './clock.ts'
import { PlayTime } from './PlayTime.tsx'
import { SheetButton } from './SheetButton.tsx'

interface Props {
  readonly layoutName: StringKey
  readonly tiles: number
  readonly hintsUsed: number
  readonly undosUsed: number
  /** Play time, or null when the timer is off. */
  readonly clock: Clock | null
  readonly now: () => number
  readonly onAgain: () => void
  readonly onChoose: (e: MouseEvent<HTMLButtonElement>) => void
}

/** Shown on the table once the board is clear. No confetti. */
export function WinCard({ layoutName, tiles, hintsUsed, undosUsed, clock, now, onAgain, onChoose }: Props) {
  const t = useT()
  const titleId = useId()
  const again = useRef<HTMLDivElement>(null)
  useEffect(() => {
    again.current?.querySelector('button')?.focus()
  }, [])
  return (
    <div className="done">
      <section className="card" aria-labelledby={titleId} data-testid="win-card">
        <h2 id={titleId}>{t('win')}</h2>
        <p className="sub">{t('winSub')}</p>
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
