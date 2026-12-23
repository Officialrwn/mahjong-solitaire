import { useCallback, useEffect, useRef, useState } from 'react'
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
 * `launch`: whether the game at launch is a `new` deal, the `saved` game, or one that is not saved until a
 * move is made or a level is started (`none`: a test address, or no game yet behind the map), so that it
 * doesn't replace the saved game.
 *
 * Returns a function that saves before the page restarts itself: also the play time of a resumed game without
 * a move, but never over another window's save. False when the store refuses the game: a restart would lose it.
 */
export function useSaveGame(store: KeyValueStore, game: GameState, clock: Clock, now: () => number, launch: 'new' | 'saved' | 'none'): () => boolean {
  const latest = useRef({ game, clock })
  const saved = useRef(game)
  const [atLaunch] = useState(() => (launch === 'none' ? undefined : readGameText(store)))
  const mine = useRef(launch === 'new' ? atLaunch : undefined)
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
  return useCallback(() => {
    const { game: g, clock: c } = latest.current
    const refused = mine.current === null
    if (!refused && !writesOnHide(readGameText(store), mine.current ?? atLaunch)) return true
    mine.current = saveGame(store, { game: g, elapsedMs: readClock(c, now()) })
    return mine.current !== null
  }, [store, now, atLaunch])
}

/** Saves the settings whenever they change (not on start, so a `?lang=` address changes nothing saved). */
export function useSaveSettings(store: KeyValueStore, settings: Settings) {
  const first = useRef(settings)
  useEffect(() => {
    if (settings !== first.current) saveSettings(store, settings)
  }, [store, settings])
}
