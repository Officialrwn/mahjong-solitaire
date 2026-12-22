import { describe, expect, it } from 'vitest'
import oldSaves from '../e2e/fixtures/old-saves.json'
import { newGame, shuffle } from './core/game.ts'
import { seededRng } from './core/rng.ts'
import {
  CARDS_KEY, GAME_KEY, MAX_SAVED_CHARS, SETTINGS_KEY, browserStore, layoutAfterOldSave, loadCardProgress, loadGame, loadSettings, memoryStore, parseSavedGame, readGameText,
  saveCardProgress, saveGame, saveSettings,
  type KeyValueStore,
} from './storage.ts'
import { DEFAULT_SETTINGS } from './ui/settings.ts'
import { EMPTY_PROGRESS } from './core/cards.ts'

const game = () => newGame('easy2', seededRng(4))
const throwing: KeyValueStore = {
  getItem: () => {
    throw new Error('SecurityError')
  },
  setItem: () => {
    throw new Error('QuotaExceededError')
  },
}

describe('saved game', () => {
  it('round-trips through the store, dropping the selection and hint', () => {
    const store = memoryStore()
    const g = { ...game(), selected: 3, hint: [1, 2] }
    saveGame(store, { game: g, elapsedMs: 4321.6 })
    expect(loadGame(store)).toEqual({ game: { ...g, selected: null, hint: [] }, elapsedMs: 4322 })
    expect(JSON.parse(store.getItem(GAME_KEY) ?? '')).toMatchObject({ v: 1 })
  })

  it('returns the text it stored, or null when the store refuses it', () => {
    const store = memoryStore()
    const text = saveGame(store, { game: game(), elapsedMs: 5 })
    expect(text).toBe(store.getItem(GAME_KEY))
    expect(saveGame(throwing, { game: game(), elapsedMs: 5 })).toBeNull()
    expect(readGameText(store)).toBe(text)
    expect(readGameText(throwing)).toBeNull()
  })

  it('is null when nothing is saved, the JSON is broken or cut off, or the version is unknown', () => {
    const store = memoryStore()
    expect(loadGame(store)).toBeNull()
    saveGame(store, { game: game(), elapsedMs: 0 })
    const good = store.getItem(GAME_KEY) ?? ''
    for (const raw of ['{', good.slice(0, good.length / 2), 'null', '[]', '"x"', good.replace('"v":1', '"v":2'), good.replace('"v":1', '"v":0'), good.replace('"v":1', '"v":"1"')]) {
      store.setItem(GAME_KEY, raw)
      expect(loadGame(store), raw.slice(0, 20)).toBeNull()
    }
  })

  it('is null when the play time is not a whole count of ms', () => {
    const store = memoryStore()
    for (const elapsedMs of [-1, 'soon', null, 1e300]) {
      store.setItem(GAME_KEY, JSON.stringify({ v: 1, game: game(), elapsedMs }))
      expect(loadGame(store)).toBeNull()
    }
  })

  it('loads a game after 2,000 shuffles', () => {
    const store = memoryStore()
    const rng = seededRng(2)
    let g = newGame('easy2', seededRng(1))
    for (let i = 0; i < 2000; i++) g = shuffle(g, rng).state
    saveGame(store, { game: g, elapsedMs: 0 })
    expect(loadGame(store)?.game).toEqual(g)
  })

  it('does not parse an oversized entry', () => {
    const store = memoryStore()
    store.setItem(GAME_KEY, JSON.stringify({ v: 1, game: game(), elapsedMs: 0, pad: 'x'.repeat(MAX_SAVED_CHARS) }))
    expect(loadGame(store)).toBeNull()
  })

  it('a store that throws on read or write loses nothing but the save', () => {
    expect(loadGame(throwing)).toBeNull()
    expect(() => saveGame(throwing, { game: game(), elapsedMs: 1 })).not.toThrow()
    expect(loadSettings(throwing)).toEqual(DEFAULT_SETTINGS)
    expect(() => saveSettings(throwing, DEFAULT_SETTINGS)).not.toThrow()
  })
})

describe('a game saved on a board of an earlier version', () => {
  it.each(Object.entries(oldSaves))('%s is not resumed; the next game has the same difficulty', (name, save) => {
    const store = memoryStore()
    store.setItem(GAME_KEY, JSON.stringify(save))
    expect(loadGame(store)).toBeNull()
    expect(layoutAfterOldSave(store)).toBe(name.startsWith('turtle') ? 'hard2' : name.startsWith('medium') ? 'medium2' : 'easy2')
  })

  it('is not read as a new board when its id is changed', () => {
    for (const save of Object.values(oldSaves)) {
      for (const layout of ['easy2', 'medium2', 'hard2']) expect(parseSavedGame({ ...save, game: { ...save.game, layout } })).toBeNull()
    }
  })

  it('names no layout for a new save, another version or anything broken', () => {
    const store = memoryStore()
    expect(layoutAfterOldSave(store)).toBeNull()
    saveGame(store, { game: game(), elapsedMs: 0 })
    expect(layoutAfterOldSave(store)).toBeNull()
    for (const raw of ['{', 'null', '[]', '{"v":1}', '{"v":1,"game":null}', '{"v":1,"game":{"layout":5}}', '{"v":2,"game":{"layout":"turtle"}}']) {
      store.setItem(GAME_KEY, raw)
      expect(layoutAfterOldSave(store), raw).toBeNull()
    }
    expect(layoutAfterOldSave(throwing)).toBeNull()
  })
})

describe('saved settings', () => {
  it('round-trip, and default when missing, broken or another version', () => {
    const store = memoryStore()
    expect(loadSettings(store)).toEqual(DEFAULT_SETTINGS)
    const mine = { ...DEFAULT_SETTINGS, language: 'vi', table: 'blue', timer: true } as const
    saveSettings(store, mine)
    expect(loadSettings(store)).toEqual(mine)
    for (const raw of ['{', JSON.stringify({ v: 2, settings: mine }), JSON.stringify(mine), 'null']) {
      store.setItem(SETTINGS_KEY, raw)
      expect(loadSettings(store)).toEqual(DEFAULT_SETTINGS)
    }
  })

  it('keep the good fields when some are bad', () => {
    const store = memoryStore()
    store.setItem(SETTINGS_KEY, JSON.stringify({ v: 1, settings: { language: 'vi', table: 'purple', timer: 'yes', sound: false } }))
    expect(loadSettings(store)).toEqual({ ...DEFAULT_SETTINGS, language: 'vi', sound: false })
  })
})

describe('family card progress', () => {
  it('round-trips the rotation and this game\'s people, versioned', () => {
    const store = memoryStore()
    expect(loadCardProgress(store)).toEqual(EMPTY_PROGRESS)
    const cards = { rotation: { shown: ['minh', 'lan'] }, game: 'easy-abc', met: ['lan'], lastCard: 5 }
    saveCardProgress(store, cards)
    expect(loadCardProgress(store)).toEqual(cards)
    expect(JSON.parse(store.getItem(CARDS_KEY) ?? '')).toEqual({ v: 1, cards })
  })

  it('is empty for broken JSON, another version or shape, and survives a store that throws', () => {
    const store = memoryStore()
    for (const raw of ['{', JSON.stringify({ v: 2, cards: { met: ['a'] } }), '[]', 'null']) {
      store.setItem(CARDS_KEY, raw)
      expect(loadCardProgress(store)).toEqual(EMPTY_PROGRESS)
    }
    expect(loadCardProgress(throwing)).toEqual(EMPTY_PROGRESS)
    expect(() => saveCardProgress(throwing, EMPTY_PROGRESS)).not.toThrow()
  })
})

describe('browserStore', () => {
  it('uses localStorage, or a memory store when reading it throws', () => {
    const local = memoryStore()
    expect(browserStore({ localStorage: { ...local, length: 0, clear: () => {}, key: () => null, removeItem: () => {} } })).toMatchObject({ getItem: local.getItem })
    const blocked = {
      get localStorage(): Storage {
        throw new Error('SecurityError')
      },
    }
    const fallback = browserStore(blocked)
    fallback.setItem('k', 'v')
    expect(fallback.getItem('k')).toBe('v')
  })
})
