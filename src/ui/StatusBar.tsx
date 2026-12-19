import type { GameStatus } from '../core/game.ts'
import type { LayoutId } from '../core/layouts.ts'
import { useT } from '../i18n/index.ts'
import { LAYOUT_TEXT } from './layoutText.ts'

interface Props {
  readonly layout: LayoutId
  readonly tilesLeft: number
  readonly pairs: number
  readonly status: GameStatus
  /** Elapsed play time as m:ss, or null when the timer is off. */
  readonly time: string | null
}

export function StatusBar({ layout, tilesLeft, pairs, status, time }: Props) {
  const t = useT()
  return (
    <div className="status" role="status" data-testid="status" data-state={status}>
      <span>{t(LAYOUT_TEXT[layout].name)}</span>
      {status === 'won' ? (
        <b>{t('win')}</b>
      ) : (
        <>
          <b>{t('left', { n: tilesLeft })}</b>
          <span className={pairs ? undefined : 'warn'}>{pairs ? t('pairs', { count: pairs }) : t('noPairs')}</span>
        </>
      )}
      {time !== null && (
        <span className="time" data-testid="timer" aria-label={`${t('time')} ${time}`}>
          {time}
        </span>
      )}
    </div>
  )
}
