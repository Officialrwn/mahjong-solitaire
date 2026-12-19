import type { GameStatus } from '../core/game.ts'
import type { LayoutId } from '../core/layouts.ts'
import { t, type StringKey } from './strings.ts'

const LAYOUT_NAME: Readonly<Record<LayoutId, StringKey>> = { easy: 'easy', medium: 'medium', turtle: 'normal' }

interface Props {
  readonly layout: LayoutId
  readonly tilesLeft: number
  readonly pairs: number
  readonly status: GameStatus
}

export function StatusBar({ layout, tilesLeft, pairs, status }: Props) {
  return (
    <div className="status" role="status" data-testid="status" data-state={status}>
      <span>{t(LAYOUT_NAME[layout])}</span>
      {status === 'won' ? (
        <b>{t('win')}</b>
      ) : (
        <>
          <b>{t('left', { n: tilesLeft })}</b>
          <span className={pairs ? undefined : 'warn'}>{pairs ? t('pairs', { count: pairs }) : t('noPairs')}</span>
        </>
      )}
    </div>
  )
}
