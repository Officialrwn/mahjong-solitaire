import type { KeyValueStore } from '../storage.ts'
import type { Language } from '../i18n/index.ts'
import { FamilyCard } from './FamilyCard.tsx'
import { TileCard } from './TileCard.tsx'
import { useFamily, type FamilySource } from './useFamily.ts'
import { useTileCards } from './useTileCards.ts'

type Moment = Parameters<typeof useTileCards>[1] & Parameters<typeof useFamily>[1]

/**
 * The card a match brings: a family card on its cadence when the family feature is on, else a tile card
 * on every match. Also what the board, the cover and the sheets need to know about them.
 */
export function useMatchCards(source: FamilySource, moment: Moment, store: KeyValueStore, lang: Language) {
  const fam = useFamily(source, moment, store, lang)
  const tiles = useTileCards(!source.on, moment, source.reduced)
  const flying = fam.card ?? tiles.card
  return {
    fam,
    tiles,
    /** The matched tiles flying into a card (hidden on the board). */
    flown: flying && !flying.reduced ? flying.ids : [],
    cover: { family: fam.card !== null, tile: tiles.card !== null, tileCovers: tiles.card !== null && !tiles.card.leaving },
  }
}

/** Renders the card being shown, if any. */
export function MatchCards({ cards, bigNumbers }: { cards: ReturnType<typeof useMatchCards>; bigNumbers: boolean }) {
  const { card, close } = cards.fam
  const { card: tile, leave, close: closeTile } = cards.tiles
  return (
    <>
      {card && <FamilyCard key={card.seq} face={card.face} ids={card.ids} reduced={card.reduced} onClosed={close} />}
      {tile && (
        <TileCard
          key={tile.seq}
          face={tile.face}
          ids={tile.ids}
          reduced={tile.reduced}
          bigNumbers={bigNumbers}
          onLeave={() => leave(tile.seq)}
          onClosed={() => closeTile(tile.seq)}
        />
      )}
    </>
  )
}
