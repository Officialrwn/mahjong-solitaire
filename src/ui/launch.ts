import { status } from '../core/game.ts'
import type { SavedGame, View } from '../storage.ts'

/** What the app opens with. */
export interface Launch {
  /** The game to bring back, or null to deal one. */
  readonly saved: SavedGame | null
  /** No game yet: this level lies ready behind the map, and is not saved until it is started. */
  readonly ready: number | null
  readonly view: View
}

interface Found {
  /** The address asks for a test game. */
  readonly fromUrl: boolean
  readonly saved: SavedGame | null
  /** A game of an earlier version was saved, which can't be resumed: a new one of the same difficulty is dealt. */
  readonly oldSave: boolean
  /** The view noted before the page restarted itself; null on any other launch. */
  readonly noted: View | null
  readonly level: number
}

/** A game in progress opens on its board, anything else on the map; after a restart, what was on screen. */
export function launchWith({ fromUrl, saved, oldSave, noted, level }: Found): Launch {
  if (fromUrl) return { saved: null, ready: null, view: 'board' }
  if (saved) return { saved, ready: null, view: noted ?? (status(saved.game) === 'won' ? 'map' : 'board') }
  return oldSave ? { saved: null, ready: null, view: 'board' } : { saved: null, ready: level, view: 'map' }
}
