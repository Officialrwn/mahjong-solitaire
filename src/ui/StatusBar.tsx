import type { GameStatus } from '../core/game.ts'
import type { LayoutId } from '../core/layouts.ts'
import { useT } from '../i18n/index.ts'
import type { Clock } from './clock.ts'
import { boardName, LAYOUT_NAME } from './layoutText.ts'
import { PlayTime } from './PlayTime.tsx'

interface Props {
  readonly layout: LayoutId
  /** The level being played, or null for a game outside the levels. */
  readonly level: number | null
  readonly tilesLeft: number
  readonly pairs: number
  readonly status: GameStatus
  /** Play time, or null when the timer is off. */
  readonly clock: Clock | null
  readonly now: () => number
}

export function StatusBar({ layout, level, tilesLeft, pairs, status, clock, now }: Props) {
  const t = useT()
  const left = t('left', { n: tilesLeft })
  const pairsText = level !== null ? t('pairsShort', { count: pairs }) : pairs ? t('pairs', { count: pairs }) : t('noPairs')
  return (
    <div className={clock ? 'status timed' : 'status'} role="status" data-testid="status" data-state={status}>
      <span className="sr-only">{t(level === null ? LAYOUT_NAME[layout] : boardName(layout))}</span>
      {status === 'won' ? (
        <b>{t('win')}</b>
      ) : (
        <>
          {level !== null && <b>{t('level', { n: level })}</b>}
          {level === null ? <b data-testid="tiles-left">{left}</b> : <span data-testid="tiles-left">{left}</span>}
          <span className={pairs ? undefined : 'warn'}>{pairsText}</span>
        </>
      )}
      {clock !== null && (
        <PlayTime clock={clock} now={now}>
          {(time) => (
            <span className="time" data-testid="timer" aria-label={`${t('time')} ${time}`}>
              {time}
            </span>
          )}
        </PlayTime>
      )}
    </div>
  )
}
