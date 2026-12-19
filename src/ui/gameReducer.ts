import { clearHint, hint, shuffle, tap, undo, type GameState, type TapResult } from '../core/game.ts'
import { seededRng } from '../core/rng.ts'
import type { StringKey } from './strings.ts'

export type GameAction =
  | { readonly type: 'tap'; readonly id: number }
  | { readonly type: 'hint' }
  | { readonly type: 'undo' }
  /** The seed is drawn by the caller so the reducer stays pure. */
  | { readonly type: 'shuffle'; readonly seed: number }
  | { readonly type: 'clearHint' }

/** Something the board shows once: a toast, a shake, the match animation and click. */
export type GameEvent =
  | { readonly kind: 'blocked'; readonly id: number }
  | { readonly kind: 'mismatch' }
  | { readonly kind: 'matched'; readonly ids: readonly number[] }
  | { readonly kind: 'noHint' }
  | { readonly kind: 'undoEmpty' }
  | { readonly kind: 'shuffled' }

export interface UiState {
  readonly game: GameState
  /** The last event and its sequence number (a new event always gets a new number). */
  readonly event: GameEvent | null
  readonly seq: number
}

export const TOASTS: Readonly<Partial<Record<GameEvent['kind'], StringKey>>> = {
  blocked: 'blocked',
  mismatch: 'nomatch',
  noHint: 'noHint',
  undoEmpty: 'undoEmpty',
  shuffled: 'shuffled',
}

export const initUi = (game: GameState): UiState => ({ game, event: null, seq: 0 })

function tapEvent(result: TapResult, id: number, selected: number | null): GameEvent | null {
  if (result === 'blocked') return { kind: 'blocked', id }
  if (result === 'mismatch') return { kind: 'mismatch' }
  if (result === 'matched' && selected !== null) return { kind: 'matched', ids: [selected, id] }
  return null
}

function step(game: GameState, action: GameAction): { game: GameState; event: GameEvent | null } {
  switch (action.type) {
    case 'tap': {
      const out = tap(game, action.id)
      return { game: out.state, event: tapEvent(out.result, action.id, game.selected) }
    }
    case 'hint': {
      const out = hint(game)
      return { game: out.state, event: out.result === 'noPairs' ? { kind: 'noHint' } : null }
    }
    case 'undo': {
      const out = undo(game)
      return { game: out.state, event: out.result === 'nothingToUndo' ? { kind: 'undoEmpty' } : null }
    }
    case 'shuffle': {
      const out = shuffle(game, seededRng(action.seed))
      return { game: out.state, event: out.result === 'shuffled' ? { kind: 'shuffled' } : null }
    }
    case 'clearHint':
      return { game: clearHint(game), event: null }
  }
}

/** Applies an action through the core; keeps the previous event when the action raises none. */
export function gameReducer(ui: UiState, action: GameAction): UiState {
  const { game, event } = step(ui.game, action)
  if (event) return { game, event, seq: ui.seq + 1 }
  return game === ui.game ? ui : { ...ui, game }
}
