import { useEffect, useMemo, useRef, useState } from 'react'
import { cardOnMatch, gameKey, metFor, type CardProgress } from '../core/cards.ts'
import type { Family } from '../core/family.ts'
import type { GameState } from '../core/game.ts'
import type { Rng } from '../core/rng.ts'
import { loadCardProgress, saveCardProgress, type KeyValueStore } from '../storage.ts'
import type { GameEvent } from './gameReducer.ts'

/** A card being shown: who, for which match, and how. */
export interface ShownCard {
  readonly seq: number
  readonly id: string
  /** The matched tiles, which fly into the card. */
  readonly ids: readonly number[]
  /** Only cross-fade, no flight. */
  readonly reduced: boolean
}

interface Moment {
  readonly game: Pick<GameState, 'layout' | 'tiles' | 'initialFaces'>
  readonly event: GameEvent | null
  readonly seq: number
}

/** Saves the progress whenever it changes, not on start. */
function useSaveProgress(store: KeyValueStore, progress: CardProgress) {
  const first = useRef(progress)
  useEffect(() => {
    if (progress !== first.current) saveCardProgress(store, progress)
  }, [store, progress])
}

/**
 * Family cards: on every 5th match and the last pair, picks the next person in the rotation (saved,
 * across games) and shows their card. Also gives this game's people for the win card; a new deal or a
 * restart starts that list afresh. No family (or one still loading): no cards.
 */
export function useFamilyCards(family: Family | null, { game, event, seq }: Moment, store: KeyValueStore, rng: Rng, reduced: () => boolean) {
  const [progress, setProgress] = useState(() => loadCardProgress(store))
  const [card, setCard] = useState<ShownCard | null>(null)
  const key = useMemo(() => gameKey(game.layout, game.initialFaces), [game.layout, game.initialFaces])
  useSaveProgress(store, progress)
  // Worked out while rendering (not in an effect), so the card mounts in the same commit as the match
  // and measures the matched tiles before their usual fade shows.
  const [dealt, setDealt] = useState(game.initialFaces)
  if (dealt !== game.initialFaces) {
    setDealt(game.initialFaces)
    setProgress((p) => ({ ...p, game: key, met: [], lastCard: 0 }))
  }
  const [heard, setHeard] = useState(seq)
  if (heard !== seq) {
    setHeard(seq)
    const matched = game.tiles.filter((t) => t.gone).length / 2
    const out =
      event?.kind === 'matched' && family
        ? cardOnMatch(progress, key, family.people.map((p) => p.id), matched, game.tiles.length / 2 - matched, rng)
        : null
    if (out && event?.kind === 'matched') {
      setProgress(out.progress)
      setCard({ seq, id: out.id, ids: event.ids, reduced: reduced() })
    }
  }
  return { card, met: metFor(progress, key), close: () => setCard(null) }
}
