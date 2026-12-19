import { useEffect, useMemo, useReducer, useRef } from 'react'
import { newGame } from '../core/game.ts'
import { seededRng, type Rng } from '../core/rng.ts'
import { MATCH_MS } from './Board.tsx'
import { gameReducer, initUi, type GameAction, type UiState } from './gameReducer.ts'
import type { StartOptions } from './options.ts'

export const HINT_MS = 3200

export interface GameControls {
  readonly tap: (id: number) => void
  readonly hint: () => void
  readonly undo: () => void
  readonly shuffle: () => void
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

/** The game state through the core reducer, plus the hint and match-animation timers. A seed makes the deal and shuffles repeatable. */
export function useGame({ layout, seed }: StartOptions): [UiState, GameControls] {
  const rng = useRef<Rng>(seed === null ? Math.random : seededRng(seed + 1))
  const [ui, dispatch] = useReducer(gameReducer, null, () =>
    initUi(newGame(layout, seed === null ? Math.random : seededRng(seed))),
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
    () => ({
      tap: (id) => dispatch({ type: 'tap', id }),
      hint: () => dispatch({ type: 'hint' }),
      undo: () => dispatch({ type: 'undo' }),
      shuffle: () => dispatch({ type: 'shuffle', seed: Math.floor(rng.current() * 2 ** 31) }),
    }),
    [],
  )
  return [ui, controls]
}
