import { useEffect, useMemo, useReducer, useRef } from 'react'
import { newGame, type GameState } from '../core/game.ts'
import { LAST_LEVEL, levelDeal, levelGame } from '../core/levels.ts'
import { seededRng, type Rng } from '../core/rng.ts'
import { MATCH_MS } from './Board.tsx'
import { gameReducer, initUi, resumeUi, type GameAction, type UiState } from './gameReducer.ts'
import type { Launch } from './launch.ts'
import type { StartOptions } from './options.ts'
import { TEST_BOARDS } from './testBoards.ts'

export const HINT_MS = 3200

export interface GameControls {
  readonly tap: (id: number) => void
  readonly hint: () => void
  readonly undo: () => void
  readonly shuffle: () => void
  readonly startLevel: (level: number) => void
  readonly restart: () => void
  /** Holds or runs the play clock (a sheet is open, the page is hidden). */
  readonly pause: (paused: boolean) => void
}

function firstGame({ layout, seed, board }: StartOptions, ready: number | null): GameState {
  if (ready !== null) return levelGame(ready)
  if (board) return TEST_BOARDS[board]()
  return newGame(layout, seed === null ? Math.random : seededRng(seed))
}

/** One timer per leaving pair, each sending its own leftDone, so a later match can't cut an earlier fade. */
function useLeftTimers(leaving: UiState['leaving'], dispatch: (action: GameAction) => void) {
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())
  useEffect(() => {
    const map = timers.current
    for (const { seq } of leaving) {
      if (map.has(seq)) continue
      map.set(seq, setTimeout(() => {
        map.delete(seq)
        dispatch({ type: 'leftDone', seq })
      }, MATCH_MS))
    }
  }, [leaving, dispatch])
  useEffect(() => {
    const map = timers.current
    return () => {
      for (const timer of map.values()) clearTimeout(timer)
      map.clear()
    }
  }, [])
}

/**
 * The game state through the core reducer, plus the hint and match-animation timers. A seed makes the
 * deal and the shuffles repeatable; `now` is the clock (ms) for the play timer. A saved game, when given,
 * comes back in place of a new deal.
 */
export function useGame(options: StartOptions, now: () => number, { saved, ready }: Pick<Launch, 'saved' | 'ready'>): [UiState, GameControls] {
  const { seed } = options
  const rng = useRef<Rng>(seed === null ? Math.random : seededRng(seed + 1))
  const [ui, dispatch] = useReducer(gameReducer, null, () =>
    saved ? resumeUi(saved.game, saved.elapsedMs) : initUi(firstGame(options, ready), now()),
  )
  const shownHint = ui.game.hint
  const { hintSeq } = ui
  useEffect(() => {
    if (shownHint.length === 0) return
    const timer = setTimeout(() => dispatch({ type: 'clearHint' }), HINT_MS)
    return () => clearTimeout(timer)
  }, [shownHint, hintSeq])
  useLeftTimers(ui.leaving, dispatch)
  const controls = useMemo<GameControls>(
    () => {
      const draw = () => Math.floor(rng.current() * 2 ** 31)
      return {
        tap: (id) => dispatch({ type: 'tap', id, now: now() }),
        hint: () => dispatch({ type: 'hint' }),
        undo: () => dispatch({ type: 'undo', now: now() }),
        shuffle: () => dispatch({ type: 'shuffle', seed: draw() }),
        startLevel: (wanted) => {
          const level = Math.min(wanted, LAST_LEVEL)
          dispatch({ type: 'newGame', ...levelDeal(level), level, now: now() })
        },
        restart: () => dispatch({ type: 'restart', now: now() }),
        pause: (paused) => dispatch({ type: 'pause', paused, now: now() }),
      }
    },
    [now],
  )
  return [ui, controls]
}
