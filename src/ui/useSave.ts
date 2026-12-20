import { useEffect, useRef } from 'react'
import type { GameState } from '../core/game.ts'
import { saveGame, saveSettings, type KeyValueStore } from '../storage.ts'
import { readClock, type Clock } from './clock.ts'
import type { Settings } from './settings.ts'

/** The same game position and counters; a selection or a hint ring coming and going is not progress. */
export const sameProgress = (a: GameState, b: GameState): boolean =>
  a.layout === b.layout && a.tiles === b.tiles && a.history === b.history && a.hintsUsed === b.hintsUsed && a.undosUsed === b.undosUsed

/**
 * Saves the game after every change of position or counters, and when the page is hidden or left
 * (iOS can end a Home Screen app without warning). A game started from a test address
 * (`fromUrl`) is not saved until a move is made, so it doesn't replace the saved game.
 */
export function useSaveGame(store: KeyValueStore, game: GameState, clock: Clock, now: () => number, fromUrl: boolean) {
  const latest = useRef({ game, clock })
  const saved = useRef(game)
  const moved = useRef(!fromUrl)
  useEffect(() => {
    latest.current = { game, clock }
    if (sameProgress(game, saved.current)) return
    saved.current = game
    moved.current = true
    saveGame(store, { game, elapsedMs: readClock(clock, now()) })
  }, [store, game, clock, now])
  useEffect(() => {
    const save = () => {
      if (!moved.current) return
      const { game: g, clock: c } = latest.current
      saveGame(store, { game: g, elapsedMs: readClock(c, now()) })
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') save()
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', save)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', save)
    }
  }, [store, now])
}

/** Saves the settings whenever they change (not on start, so a `?lang=` address changes nothing saved). */
export function useSaveSettings(store: KeyValueStore, settings: Settings) {
  const first = useRef(settings)
  useEffect(() => {
    if (settings !== first.current) saveSettings(store, settings)
  }, [store, settings])
}
