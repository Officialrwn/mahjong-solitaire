import type { Rng } from './rng.ts'
import { facesMatch, pickPairs, type Face } from './tiles.ts'
import { LAYOUTS, type LayoutId, type Position } from './layouts.ts'
import { firstFreePair, isFree, pairCount } from './rules.ts'
import { dealPairs, reshuffle, type Deal } from './deal.ts'

export interface Tile extends Position {
  readonly id: number
  readonly face: Face
  readonly gone: boolean
}

export type UndoEntry =
  | { readonly kind: 'match'; readonly ids: readonly [number, number] }
  | { readonly kind: 'shuffle'; readonly faces: readonly Face[] }

/** The whole game, as plain JSON (no classes, no undefined) so it can be saved as is. */
export interface GameState {
  readonly layout: LayoutId
  readonly tiles: readonly Tile[]
  readonly initialFaces: readonly Face[]
  readonly selected: number | null
  readonly hint: readonly number[]
  readonly history: readonly UndoEntry[]
  readonly hintsUsed: number
  readonly undosUsed: number
  /** Shuffles made since the deal; an undone one still counts. */
  readonly shufflesUsed: number
  /** The level this deal belongs to, or null for a game outside the levels (it earns no stars). */
  readonly level: number | null
}

export type GameStatus = 'playing' | 'won' | 'stuck'
export type TapResult = 'selected' | 'deselected' | 'blocked' | 'mismatch' | 'matched' | 'ignored'
export type HintResult = 'hint' | 'noPairs'
export type UndoResult = 'undone' | 'nothingToUndo'
export type ShuffleResult = 'shuffled' | 'cannotShuffle'

export interface Outcome<R> {
  readonly state: GameState
  readonly result: R
}

export function createGame(layout: LayoutId, positions: readonly Position[], faces: readonly Face[], level: number | null = null): GameState {
  if (faces.length !== positions.length) throw new Error('One face per position')
  const tiles = positions.map((p, id): Tile => {
    const face = faces[id]
    if (face === undefined) throw new Error(`No face for position ${id}`)
    return { id, x: p.x, y: p.y, layer: p.layer, face, gone: false }
  })
  return { layout, tiles, initialFaces: faces.slice(), selected: null, hint: [], history: [], hintsUsed: 0, undosUsed: 0, shufflesUsed: 0, level }
}

/** A winnable deal of a whole layout, with the order that clears it. */
export function dealLayout(layout: LayoutId, rng: Rng): Deal {
  const positions = LAYOUTS[layout]
  const deal = dealPairs(positions, pickPairs(positions.length / 2, rng), rng)
  if (!deal) throw new Error(`No winnable deal found for ${layout}`)
  return deal
}

export const newGame = (layout: LayoutId, rng: Rng, level: number | null = null): GameState =>
  createGame(layout, LAYOUTS[layout], dealLayout(layout, rng).faces, level)

export const liveTiles = (state: GameState): Tile[] => state.tiles.filter((t) => !t.gone)

/** Pairs that can be played now (for the status line). */
export const pairsLeft = (state: GameState): number => pairCount(liveTiles(state))

export function status(state: GameState): GameStatus {
  const live = liveTiles(state)
  if (live.length === 0) return 'won'
  return pairCount(live) === 0 ? 'stuck' : 'playing'
}

const setGone = (tiles: readonly Tile[], ids: readonly number[], gone: boolean): Tile[] =>
  tiles.map((t) => (ids.includes(t.id) ? { ...t, gone } : t))

export function tap(state: GameState, id: number): Outcome<TapResult> {
  const tile = state.tiles[id]
  if (!tile || tile.gone) return { state, result: 'ignored' }
  if (!isFree(tile, liveTiles(state))) return { state, result: 'blocked' }
  const base = { ...state, hint: [] }
  const sel = state.selected === null ? undefined : state.tiles[state.selected]
  if (!sel || sel.gone) return { state: { ...base, selected: id }, result: 'selected' }
  if (sel.id === id) return { state: { ...base, selected: null }, result: 'deselected' }
  if (!facesMatch(sel.face, tile.face)) return { state: { ...base, selected: id }, result: 'mismatch' }
  const ids = [sel.id, id] as const
  return {
    state: { ...base, selected: null, tiles: setGone(state.tiles, ids, true), history: [...state.history, { kind: 'match', ids }] },
    result: 'matched',
  }
}

export function hint(state: GameState): Outcome<HintResult> {
  const pair = firstFreePair(liveTiles(state))
  if (!pair) return { state, result: 'noPairs' }
  if (state.hint.length === 2 && pair.every((id) => state.hint.includes(id))) return { state, result: 'hint' }
  return { state: { ...state, hint: [...pair], selected: null, hintsUsed: state.hintsUsed + 1 }, result: 'hint' }
}

/** Hides a shown hint (the board shows it for a few seconds) without touching the counters. */
export const clearHint = (state: GameState): GameState => (state.hint.length === 0 ? state : { ...state, hint: [] })

export function undo(state: GameState): Outcome<UndoResult> {
  const last = state.history.at(-1)
  if (!last) return { state, result: 'nothingToUndo' }
  const tiles =
    last.kind === 'match'
      ? setGone(state.tiles, last.ids, false)
      : state.tiles.map((t, i) => ({ ...t, face: last.faces[i] ?? t.face }))
  return {
    state: { ...state, tiles, history: state.history.slice(0, -1), selected: null, hint: [], undosUsed: state.undosUsed + 1 },
    result: 'undone',
  }
}

/**
 * Re-deals the faces left on the board onto the same positions so the board stays winnable.
 * A shuffle right after a shuffle joins it: one undo goes back to before the first, so history
 * holds at most one shuffle between matches.
 */
export function shuffle(state: GameState, rng: Rng): Outcome<ShuffleResult> {
  const live = liveTiles(state)
  const deal = live.length < 2 ? null : reshuffle(live, live.map((t) => t.face), rng)
  if (!deal) return { state, result: 'cannotShuffle' }
  const newFace = new Map(live.map((t, i) => [t.id, deal.faces[i] ?? t.face]))
  const last = state.history.at(-1)
  const history: readonly UndoEntry[] =
    last?.kind === 'shuffle' ? state.history : [...state.history, { kind: 'shuffle', faces: state.tiles.map((t) => t.face) }]
  return {
    state: {
      ...state,
      tiles: state.tiles.map((t) => ({ ...t, face: newFace.get(t.id) ?? t.face })),
      history,
      selected: null,
      hint: [],
      shufflesUsed: state.shufflesUsed + 1,
    },
    result: 'shuffled',
  }
}

/** The same deal from the start, with counters and history cleared. */
export const restart = (state: GameState): GameState =>
  createGame(state.layout, state.tiles, state.initialFaces, state.level)
