import type { GameState } from '../core/game.ts'
import { useT } from '../i18n/index.ts'
import type { Clock } from './clock.ts'
import { LAYOUT_NAME } from './layoutText.ts'
import { PlayTime } from './PlayTime.tsx'

interface Props {
  readonly game: Pick<GameState, 'layout' | 'tiles' | 'hintsUsed' | 'undosUsed'>
  /** Play time, or null when the timer is off. */
  readonly clock: Clock | null
  readonly now: () => number
}

/** The counts of a won game outside the levels. */
export function Receipt({ game, clock, now }: Props) {
  const t = useT()
  const tiles = game.tiles.length
  return (
    <dl className="rcpt">
      <dt>{t('layout')}</dt>
      <dd>{`${t(LAYOUT_NAME[game.layout])} · ${tiles}`}</dd>
      <dt>{t('matched')}</dt>
      <dd>{tiles / 2}</dd>
      <dt>{t('hintsUsed')}</dt>
      <dd>{game.hintsUsed}</dd>
      <dt>{t('undosUsed')}</dt>
      <dd>{game.undosUsed}</dd>
      {clock !== null && (
        <>
          <dt>{t('time')}</dt>
          <PlayTime clock={clock} now={now}>
            {(time) => <dd data-testid="win-time">{time}</dd>}
          </PlayTime>
        </>
      )}
    </dl>
  )
}
