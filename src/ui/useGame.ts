import { useEffect, useMemo, useReducer, useRef } from 'react'
import { newGame } from '../core/game.ts'
import { seededRng, type Rng } from '../core/rng.ts'
import { gameReducer, initUi, type UiState } from './gameReducer.ts'
import type { StartOptions } from './options.ts'

export const HINT_MS = 3200

export interface GameControls {
  readonly tap: (id: number) => void
  readonly hint: () => void
  readonly undo: () => void
  readonly shuffle: () => void
}

/** The game state through the core reducer, plus the hint timer. A seed makes the deal and shuffles repeatable. */
export function useGame({ layout, seed }: StartOptions): [UiState, GameControls] {
  const rng = useRef<Rng>(seed === null ? Math.random : seededRng(seed + 1))
  const [ui, dispatch] = useReducer(gameReducer, null, () =>
    initUi(newGame(layout, seed === null ? Math.random : seededRng(seed))),
  )
  const shownHint = ui.game.hint
  useEffect(() => {
    if (shownHint.length === 0) return
    const timer = setTimeout(() => dispatch({ type: 'clearHint' }), HINT_MS)
    return () => clearTimeout(timer)
  }, [shownHint])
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
