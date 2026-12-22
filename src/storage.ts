import { parseProgress, type CardProgress } from './core/cards.ts'
import type { GameState } from './core/game.ts'
import { field, isCount, isRecord } from './core/json.ts'
import { successorOf, type LayoutId } from './core/layouts.ts'
import { parseGameState } from './core/parseGame.ts'
import { DEFAULT_SETTINGS, parseSettings, type Settings } from './ui/settings.ts'

/** The part of localStorage this uses; tests pass an in-memory one. */
export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem'>

const VERSION = 1
export const GAME_KEY = `mahjong.game.v${VERSION}`
export const SETTINGS_KEY = `mahjong.settings.v${VERSION}`
export const CARDS_KEY = `mahjong.cards.v${VERSION}`
/** A saved game is far smaller; anything bigger is not ours and is not parsed. */
export const MAX_SAVED_CHARS = 2_000_000

/** The game in progress (or just won) and its play time, saved with the clock stopped. */
export interface SavedGame {
  readonly game: GameState
  readonly elapsedMs: number
}

function readText(store: KeyValueStore, key: string): string | null {
  try {
    return store.getItem(key)
  } catch {
    return null
  }
}

function readJson(store: KeyValueStore, key: string): unknown {
  try {
    const raw = readText(store, key)
    return raw === null || raw.length > MAX_SAVED_CHARS ? null : JSON.parse(raw)
  } catch {
    return null
  }
}

/** Writes the value as JSON and returns the text written, or null when the store refuses it. */
function writeJson(store: KeyValueStore, key: string, value: unknown): string | null {
  const text = JSON.stringify(value)
  try {
    store.setItem(key, text)
    return text
  } catch {
    // Storage full or blocked (private mode): the game goes on unsaved.
    return null
  }
}

/** The body of a `{ v: 1, … }` envelope, or undefined for any other shape or version. */
const body = (v: unknown, name: string): unknown => (isRecord(v) && field(v, 'v') === VERSION ? field(v, name) : undefined)

export function parseSavedGame(v: unknown): SavedGame | null {
  const game = parseGameState(body(v, 'game'))
  const elapsedMs = isRecord(v) ? field(v, 'elapsedMs') : undefined
  return game && isCount(elapsedMs) ? { game, elapsedMs } : null
}

export const loadGame = (store: KeyValueStore): SavedGame | null => parseSavedGame(readJson(store, GAME_KEY))

/**
 * For a game saved on a board of an earlier version, which can't be resumed: today's layout of the same
 * difficulty, to deal instead. Null for anything else.
 */
export function layoutAfterOldSave(store: KeyValueStore): LayoutId | null {
  const game = body(readJson(store, GAME_KEY), 'game')
  return isRecord(game) ? successorOf(field(game, 'layout')) : null
}

/** The saved game exactly as stored, to tell whether another window has saved since. */
export const readGameText = (store: KeyValueStore): string | null => readText(store, GAME_KEY)

/** Saves the game and returns the text written, or null when the store refuses it. */
export function saveGame(store: KeyValueStore, { game, elapsedMs }: SavedGame): string | null {
  const kept: GameState = { ...game, selected: null, hint: [] }
  return writeJson(store, GAME_KEY, { v: VERSION, game: kept, elapsedMs: Math.max(0, Math.round(elapsedMs)) })
}

export const loadSettings = (store: KeyValueStore): Settings => parseSettings(body(readJson(store, SETTINGS_KEY), 'settings')) ?? DEFAULT_SETTINGS

export function saveSettings(store: KeyValueStore, settings: Settings): void {
  writeJson(store, SETTINGS_KEY, { v: VERSION, settings })
}

/** The family card rotation and this game's cards; empty when nothing (or something else) is saved. */
export const loadCardProgress = (store: KeyValueStore): CardProgress => parseProgress(body(readJson(store, CARDS_KEY), 'cards'))

export function saveCardProgress(store: KeyValueStore, cards: CardProgress): void {
  writeJson(store, CARDS_KEY, { v: VERSION, cards })
}

/** A store that lives only as long as the page (tests, and a browser that blocks localStorage). */
export function memoryStore(): KeyValueStore {
  const items = new Map<string, string>()
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, String(value)),
  }
}

/** The page's localStorage, or a memory store when reading it throws (storage disabled). */
export function browserStore(win: Pick<Window, 'localStorage'>): KeyValueStore {
  try {
    return win.localStorage
  } catch {
    return memoryStore()
  }
}
