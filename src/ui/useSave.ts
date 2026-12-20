import { useEffect, useRef, useState } from 'react'
import type { GameState } from '../core/game.ts'
import { readGameText, saveGame, saveSettings, type KeyValueStore } from '../storage.ts'
import { readClock, type Clock } from './clock.ts'
import type { Settings } from './settings.ts'

/** The same game position and counters; a selection or a hint ring coming and going is not progress. */
export const sameProgress = (a: GameState, b: GameState): boolean =>
  a.layout === b.layout && a.tiles === b.tiles && a.history === b.history && a.hintsUsed === b.hintsUsed && a.undosUsed === b.undosUsed

/**
 * Whether hiding the page writes the game: only if the stored save is still `mine`, the text this
 * window last wrote (or, for a new deal it has not written yet, what was stored when it dealt).
 * `mine` undefined: a resumed or test-address game this window has not written, which never writes
 * on hide. Anything else stored means another window has saved since, so this one leaves it.
 */
export const writesOnHide = (stored: string | null, mine: string | null | undefined): boolean => mine !== undefined && stored === mine

/**
 * Saves the game after every change of position or counters, and when the page is hidden or left
 * (iOS can end a Home Screen app without warning) unless another window has saved since.
 * `dealtNew`: the game at launch is a new deal, not a saved game or one from a test address
 * (which is not saved until a move, so it doesn't replace the saved game).
 */
export function useSaveGame(store: KeyValueStore, game: GameState, clock: Clock, now: () => number, dealtNew: boolean) {
  const latest = useRef({ game, clock })
  const saved = useRef(game)
  const [atLaunch] = useState(() => (dealtNew ? readGameText(store) : undefined))
  const mine = useRef(atLaunch)
  useEffect(() => {
    latest.current = { game, clock }
    if (sameProgress(game, saved.current)) return
    saved.current = game
    mine.current = saveGame(store, { game, elapsedMs: readClock(clock, now()) })
  }, [store, game, clock, now])
  useEffect(() => {
    const save = () => {
      const { game: g, clock: c } = latest.current
      if (!writesOnHide(readGameText(store), mine.current)) return
      mine.current = saveGame(store, { game: g, elapsedMs: readClock(c, now()) })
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
