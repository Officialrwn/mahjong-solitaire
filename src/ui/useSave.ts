import { useEffect, useRef } from 'react'
import type { GameState } from '../core/game.ts'
import { saveGame, saveSettings, type KeyValueStore } from '../storage.ts'
import { readClock, type Clock } from './clock.ts'
import type { Settings } from './settings.ts'

/** The same game position and counters; a selection or a hint ring coming and going is not progress. */
export const sameProgress = (a: GameState, b: GameState): boolean =>
  a.layout === b.layout && a.tiles === b.tiles && a.history === b.history && a.hintsUsed === b.hintsUsed && a.undosUsed === b.undosUsed

/**
 * Whether hiding the page writes the game: only a deal nothing saved yet (`hidden` null) or progress
 * this tab made since it loaded or last wrote on hide. An idle tab never writes, so it can't
 * overwrite a newer save from another tab.
 */
export const writesOnHide = (hidden: GameState | null, game: GameState): boolean => hidden === null || !sameProgress(hidden, game)

/**
 * Saves the game after every change of position or counters, and when the page is hidden or left
 * (iOS can end a Home Screen app without warning) if this tab has progress of its own.
 * `dealtNew`: the game at launch is a new deal, not a saved game or one from a test address
 * (which is not saved until a move, so it doesn't replace the saved game).
 */
export function useSaveGame(store: KeyValueStore, game: GameState, clock: Clock, now: () => number, dealtNew: boolean) {
  const latest = useRef({ game, clock })
  const saved = useRef(game)
  const hidden = useRef(dealtNew ? null : game)
  useEffect(() => {
    latest.current = { game, clock }
    if (sameProgress(game, saved.current)) return
    saved.current = game
    saveGame(store, { game, elapsedMs: readClock(clock, now()) })
  }, [store, game, clock, now])
  useEffect(() => {
    const save = () => {
      const { game: g, clock: c } = latest.current
      if (!writesOnHide(hidden.current, g)) return
      hidden.current = g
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
