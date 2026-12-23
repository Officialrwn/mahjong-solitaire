import type { GameState } from '../core/game.ts'
import { CHAPTER, chapterOf } from '../core/levels.ts'
import { chapterDone, highestWon, MAX_STARS, starsFor, type Progress } from '../core/progress.ts'
import { useT } from '../i18n/index.ts'
import { boardName } from './layoutText.ts'
import { Star } from './Star.tsx'

function Reason({ got, text }: { got: boolean; text: string }) {
  const t = useT()
  return (
    <li>
      <Star on={got} size={26} />
      <span>{text}</span>
      <span className="sr-only">{t(got ? 'starGot' : 'starMissed')}</span>
    </li>
  )
}

/** How far the player is on the way to the next board, over all finished levels. */
function NextBoard({ progress }: { progress: Progress }) {
  const t = useT()
  const done = chapterDone(progress)
  const board = t(boardName(chapterOf(highestWon(progress) - done + CHAPTER + 1).layout))
  return (
    <div className="next">
      <b>{done === CHAPTER ? t('newBoard', { board }) : t('toBoard', { count: CHAPTER - done, board })}</b>
      <span className="bar" aria-hidden="true">
        {Array.from({ length: CHAPTER }, (_, i) => (
          <i key={i} className={i < done ? 'on' : undefined} />
        ))}
      </span>
    </div>
  )
}

/** A won level: the stars of this game, what each is for, and how far it is to the next board. */
export function LevelResult({ game, progress }: { game: Pick<GameState, 'shufflesUsed' | 'hintsUsed'>; progress: Progress }) {
  const t = useT()
  const { noShuffle, fewHints, count } = starsFor(game)
  return (
    <div className="result">
      <div className="bigstars" role="img" aria-label={t('stars', { n: count })} data-testid="win-stars" data-stars={count}>
        {Array.from({ length: MAX_STARS }, (_, i) => (
          <Star key={i} on={i < count} size={i === 1 ? 92 : 76} />
        ))}
      </div>
      <ul className="why">
        <Reason got text={t('cleared')} />
        <Reason got={noShuffle} text={t('noShuffle')} />
        <Reason got={fewHints} text={fewHints ? t('fewHints') : t('fewHintsUsed', { n: game.hintsUsed })} />
      </ul>
      <NextBoard progress={progress} />
    </div>
  )
}
