import { useEffect, useState } from 'react'
import { status, type GameState } from '../core/game.ts'
import { mergeBest, NO_PROGRESS, starsFor, type Progress } from '../core/progress.ts'
import { loadProgress, saveProgress, type KeyValueStore } from '../storage.ts'

/** The stars this game has earned: a won level's, else nothing. */
const earned = (game: GameState): Progress =>
  game.level !== null && status(game) === 'won' ? new Map([[game.level, starsFor(game).count]]) : NO_PROGRESS

/**
 * The best stars per level. A win counts and is saved in the same step as its last pair. What another window
 * saved is added when it does so, and when this one comes back to the front.
 */
export function useProgress(store: KeyValueStore, game: GameState): Progress {
  const [progress, setProgress] = useState(() => loadProgress(store))
  const all = mergeBest(progress, earned(game))
  if (all !== progress) setProgress(all)
  useEffect(() => {
    saveProgress(store, progress)
  }, [store, progress])
  useEffect(() => {
    const read = () => setProgress((p) => mergeBest(p, loadProgress(store)))
    window.addEventListener('storage', read)
    document.addEventListener('visibilitychange', read)
    return () => {
      window.removeEventListener('storage', read)
      document.removeEventListener('visibilitychange', read)
    }
  }, [store])
  return progress
}
