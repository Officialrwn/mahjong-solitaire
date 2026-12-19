import { useEffect, useId, useRef } from 'react'
import { useT, type StringKey } from '../i18n/index.ts'
import { SheetButton } from './SheetButton.tsx'

interface Props {
  readonly layoutName: StringKey
  readonly tiles: number
  readonly hintsUsed: number
  readonly undosUsed: number
  /** Play time as m:ss, or null when the timer is off. */
  readonly time: string | null
  readonly onAgain: () => void
  readonly onChoose: () => void
}

/** Shown on the table once the board is clear. No confetti. */
export function WinCard({ layoutName, tiles, hintsUsed, undosUsed, time, onAgain, onChoose }: Props) {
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
          {time !== null && (
            <>
              <dt>{t('time')}</dt>
              <dd data-testid="win-time">{time}</dd>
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
