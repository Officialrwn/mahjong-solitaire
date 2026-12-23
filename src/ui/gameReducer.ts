import {
  clearHint, hint, liveTiles, newGame, restart, shuffle, status, tap, undo, type GameState, type TapResult,
} from '../core/game.ts'
import type { LayoutId } from '../core/layouts.ts'
import { seededRng } from '../core/rng.ts'
import type { StringKey } from '../i18n/index.ts'
import { startClock, syncClock, type Clock } from './clock.ts'
import { stuckSheetFor, type StuckSheet } from './stuck.ts'

/** Seeds and times are drawn by the caller so the reducer stays pure. */
export type GameAction =
  | { readonly type: 'tap'; readonly id: number; readonly now: number }
  | { readonly type: 'hint' }
  | { readonly type: 'undo'; readonly now: number }
  | { readonly type: 'shuffle'; readonly seed: number }
  | { readonly type: 'clearHint' }
  /** The match animation of the pair matched at `seq` has finished. */
  | { readonly type: 'leftDone'; readonly seq: number }
  | { readonly type: 'newGame'; readonly layout: LayoutId; readonly seed: number; readonly level?: number; readonly now: number }
  | { readonly type: 'restart'; readonly now: number }
  /** A sheet or the win card opened or closed, or the page was hidden or shown. */
  | { readonly type: 'pause'; readonly paused: boolean; readonly now: number }

/** Something the board shows once: a toast, a shake, the match animation and click. */
export type GameEvent =
  | { readonly kind: 'blocked'; readonly id: number }
  | { readonly kind: 'mismatch' }
  | { readonly kind: 'matched'; readonly ids: readonly number[] }
  | { readonly kind: 'noHint' }
  | { readonly kind: 'undoEmpty' }
  | { readonly kind: 'shuffled' }
  | { readonly kind: 'cantShuffle' }

export interface UiState {
  readonly game: GameState
  /** The last event and its sequence number (a new event always gets a new number). */
  readonly event: GameEvent | null
  readonly seq: number
  /** The last toast, with the seq of the event that raised it; kept until a new toast replaces it. */
  readonly toast: { readonly key: StringKey; readonly seq: number } | null
  /** Matched pairs still playing their animation, each with the seq of its match. */
  readonly leaving: readonly { readonly ids: readonly number[]; readonly seq: number }[]
  /** Bumped on every Hint press that shows a pair, so pressing again restarts the ring. */
  readonly hintSeq: number
  /** The No moves left sheet to show, until a shuffle, undo, restart or new game. */
  readonly stuck: StuckSheet | null
  /** Play time of this game. */
  readonly clock: Clock
  /** The clock is held: a sheet is open or the page is hidden. */
  readonly paused: boolean
}

export const TOASTS: Readonly<Partial<Record<GameEvent['kind'], StringKey>>> = {
  blocked: 'blocked',
  mismatch: 'nomatch',
  noHint: 'noHint',
  undoEmpty: 'undoEmpty',
  shuffled: 'shuffled',
  cantShuffle: 'cantShuffle',
}

export const initUi = (game: GameState, now: number): UiState => ({
  game, event: null, seq: 0, toast: null, leaving: [], hintSeq: 0, stuck: null, clock: startClock(now), paused: false,
})

function tapEvent(result: TapResult, id: number, selected: number | null): GameEvent | null {
  if (result === 'blocked') return { kind: 'blocked', id }
  if (result === 'mismatch') return { kind: 'mismatch' }
  if (result === 'matched' && selected !== null) return { kind: 'matched', ids: [selected, id] }
  return null
}

interface Step {
  readonly game: GameState
  readonly event: GameEvent | null
  /** The new stuck sheet, or undefined to keep the current one. */
  readonly stuck?: StuckSheet | null
}

function step(game: GameState, action: GameAction): Step {
  switch (action.type) {
    case 'tap': {
      const out = tap(game, action.id)
      const stuck = out.result === 'matched' && status(out.state) === 'stuck' ? stuckSheetFor(out.state) : undefined
      return { game: out.state, event: tapEvent(out.result, action.id, game.selected), stuck }
    }
    case 'hint': {
      const out = hint(game)
      if (out.result === 'hint') return { game: out.state, event: null }
      return liveTiles(game).length > 0 ? { game, event: null, stuck: stuckSheetFor(game) } : { game, event: { kind: 'noHint' } }
    }
    case 'undo': {
      const out = undo(game)
      if (out.result === 'nothingToUndo') return { game, event: { kind: 'undoEmpty' } }
      return { game: out.state, event: null, stuck: status(out.state) === 'stuck' ? stuckSheetFor(out.state) : null }
    }
    case 'shuffle': {
      const out = shuffle(game, seededRng(action.seed))
      if (out.result === 'shuffled') return { game: out.state, event: { kind: 'shuffled' }, stuck: null }
      return status(game) === 'stuck' ? { game, event: null, stuck: 'noShuffle' } : { game, event: { kind: 'cantShuffle' } }
    }
    case 'clearHint':
      return { game: clearHint(game), event: null }
    case 'leftDone':
    case 'newGame':
    case 'restart':
    case 'pause':
      return { game, event: null }
  }
}

function withEvent(ui: UiState, game: GameState, event: GameEvent): UiState {
  const seq = ui.seq + 1
  const key = TOASTS[event.kind]
  return {
    ...ui,
    game,
    event,
    seq,
    toast: key ? { key, seq } : ui.toast,
    leaving: event.kind === 'matched' ? [...ui.leaving, { ids: event.ids, seq }] : ui.leaving,
  }
}

/**
 * A saved game coming back: the clock holds the saved play time and starts running only with play,
 * and the No moves left sheet shows again if the board is stuck.
 */
export const resumeUi = (game: GameState, elapsedMs: number): UiState => ({
  ...initUi(game, 0),
  clock: { base: elapsedMs, since: null },
  stuck: status(game) === 'stuck' ? stuckSheetFor(game) : null,
})

/** A fresh game: keeps seq counting up so a match timer still running from the old game can't clear a new pair. */
const fresh = (ui: UiState, game: GameState, now: number): UiState => ({ ...initUi(game, now), seq: ui.seq, paused: ui.paused })

function applyStep(ui: UiState, action: GameAction): UiState {
  const { game, event, stuck } = step(ui.game, action)
  const next = event ? withEvent(ui, game, event) : game === ui.game ? ui : { ...ui, game }
  return stuck === undefined || stuck === next.stuck ? next : { ...next, stuck }
}

function reduce(ui: UiState, action: GameAction): UiState {
  if (action.type === 'newGame') return fresh(ui, newGame(action.layout, seededRng(action.seed), action.level), action.now)
  if (action.type === 'restart') return fresh(ui, restart(ui.game), action.now)
  if (action.type === 'leftDone') return { ...ui, leaving: ui.leaving.filter((l) => l.seq !== action.seq) }
  if (action.type === 'pause') return ui.paused === action.paused ? ui : { ...ui, paused: action.paused }
  const next = applyStep(ui, action)
  if (action.type === 'hint' && next.game.hint.length > 0) return { ...next, hintSeq: ui.hintSeq + 1 }
  return next
}

/** Runs the clock only while the game is in progress and not paused. */
function withClock(ui: UiState, now: number): UiState {
  const clock = syncClock(ui.clock, ui.paused || status(ui.game) === 'won', now)
  return clock === ui.clock ? ui : { ...ui, clock }
}

/** Applies an action through the core; keeps the previous event when the action raises none. */
export function gameReducer(ui: UiState, action: GameAction): UiState {
  const next = reduce(ui, action)
  return 'now' in action ? withClock(next, action.now) : next
}
