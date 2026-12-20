import type { Family, Person } from '../core/family.ts'
import { relationText } from '../core/relationText.ts'
import type { Language } from '../i18n/index.ts'
import { photoUrl } from '../familyLoader.ts'

/** A person as shown on a card, the win card and the Family list. */
export interface PersonView {
  readonly id: string
  readonly name: string
  /** The line under the name, or '' for the name only. */
  readonly relation: string
  /** The photo's address, or null for the first letter. */
  readonly photo: string | null
}

export const personView = (p: Person, family: Family, lang: Language, folder: string): PersonView => ({
  id: p.id,
  name: p.name,
  relation: relationText(p, family, lang),
  photo: p.photo ? photoUrl(folder, p.photo) : null,
})

/** The people with these ids, in that order (ids no longer in the family are left out). */
export const peopleViews = (family: Family | null, ids: readonly string[], lang: Language, folder: string): PersonView[] =>
  family ? ids.flatMap((id) => family.people.filter((p) => p.id === id).map((p) => personView(p, family, lang, folder))) : []
