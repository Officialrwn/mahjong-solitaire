import type { GameState } from './core/game.ts'
import { field, isCount, isRecord } from './core/json.ts'
import { parseGameState } from './core/parseGame.ts'
import { DEFAULT_SETTINGS, parseSettings, type Settings } from './ui/settings.ts'

/** The part of localStorage this uses; tests pass an in-memory one. */
export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem'>

const VERSION = 1
export const GAME_KEY = `mahjong.game.v${VERSION}`
export const SETTINGS_KEY = `mahjong.settings.v${VERSION}`
/** A saved game is far smaller; anything bigger is not ours and is not parsed. */
export const MAX_SAVED_CHARS = 2_000_000

/** The game in progress (or just won) and its play time, saved with the clock stopped. */
export interface SavedGame {
  readonly game: GameState
  readonly elapsedMs: number
}

function readJson(store: KeyValueStore, key: string): unknown {
  try {
    const raw = store.getItem(key)
    return raw === null || raw.length > MAX_SAVED_CHARS ? null : JSON.parse(raw)
  } catch {
    return null
  }
}

function writeJson(store: KeyValueStore, key: string, value: unknown): void {
  try {
    store.setItem(key, JSON.stringify(value))
  } catch {
    // Storage full or blocked (private mode): the game goes on unsaved.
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

export function saveGame(store: KeyValueStore, { game, elapsedMs }: SavedGame): void {
  const kept: GameState = { ...game, selected: null, hint: [] }
  writeJson(store, GAME_KEY, { v: VERSION, game: kept, elapsedMs: Math.max(0, Math.round(elapsedMs)) })
}

export const loadSettings = (store: KeyValueStore): Settings => parseSettings(body(readJson(store, SETTINGS_KEY), 'settings')) ?? DEFAULT_SETTINGS

export const saveSettings = (store: KeyValueStore, settings: Settings): void => writeJson(store, SETTINGS_KEY, { v: VERSION, settings })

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
