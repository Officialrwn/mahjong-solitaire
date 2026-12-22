import type { Family } from '../core/family.ts'
import type { Rng } from '../core/rng.ts'
import type { Language } from '../i18n/index.ts'
import type { KeyValueStore } from '../storage.ts'
import { peopleViews, personView, type PersonView } from './familyView.ts'
import { useFamilyCards } from './useFamilyCards.ts'
import { useLoaded } from './useLoaded.ts'

/** Where the family cards come from: family.json, loading in the background, and its folder for the photos. */
export interface FamilySource {
  /** The build turned the family feature on (FAMILY_PATH set); off, every match brings a tile card instead. */
  readonly on: boolean
  readonly load: Promise<Family | null>
  readonly folder: string
  /** Picks who comes next in the rotation. */
  readonly rng: Rng
  /** No animations (Settings, or the device's reduced motion): cards only fade in. */
  readonly reduced: () => boolean
}

/**
 * The family once loaded, the card to show (if any) and what the win card and Family list show, in the
 * current language. Before family.json loads, or without one, there are no cards and no people.
 */
export function useFamily(source: FamilySource, moment: Parameters<typeof useFamilyCards>[1], store: KeyValueStore, lang: Language) {
  const family = useLoaded(source.load) ?? null
  const { card, met, close } = useFamilyCards(family, moment, store, source.rng, source.reduced)
  const view = (f: Family) => (id: string) => peopleViews(f, [id], lang, source.folder)[0]
  const face: PersonView | undefined = card && family ? view(family)(card.id) : undefined
  return {
    card: card && face ? { ...card, face } : null,
    met: peopleViews(family, met, lang, source.folder),
    people: family && family.people.map((p) => personView(p, family, lang, source.folder)),
    close,
  }
}
