import { useState } from 'react'
import type { GameState } from '../core/game.ts'
import type { Face } from '../core/tiles.ts'
import type { GameEvent } from './gameReducer.ts'

/** A tile card being shown: for which match, which tile, and how. */
export interface ShownTileCard {
  readonly seq: number
  readonly face: Face
  /** The matched tiles, which fly into the card. */
  readonly ids: readonly number[]
  /** Only cross-fade, no flight. */
  readonly reduced: boolean
  /** It is fading out: the board can be played again. */
  readonly leaving: boolean
}

interface Moment {
  readonly game: Pick<GameState, 'tiles'>
  readonly event: GameEvent | null
  readonly seq: number
}

/**
 * Tile cards (when the family feature is off): every match shows the matched tile's card. A new match
 * replaces the card at once, so none queue up.
 */
export function useTileCards(on: boolean, { game, event, seq }: Moment, reduced: () => boolean) {
  const [card, setCard] = useState<ShownTileCard | null>(null)
  // Worked out while rendering (not in an effect), so the card mounts in the same commit as the match
  // and measures the matched tiles before their usual fade shows.
  const [heard, setHeard] = useState(seq)
  if (heard !== seq) {
    setHeard(seq)
    const face = event?.kind === 'matched' ? game.tiles.find((t) => t.id === event.ids[0])?.face : undefined
    if (on && face && event?.kind === 'matched') setCard({ seq, face, ids: event.ids, reduced: reduced(), leaving: false })
  }
  const only = (s: number, next: (c: ShownTileCard) => ShownTileCard | null) => setCard((c) => (c && c.seq === s ? next(c) : c))
  return {
    card,
    leave: (s: number) => only(s, (c) => ({ ...c, leaving: true })),
    close: (s: number) => only(s, () => null),
  }
}
