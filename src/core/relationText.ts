import en from '../i18n/en.json'
import vi from '../i18n/vi.json'
import type { Language } from '../i18n/index.ts'
import { personById, type Family, type Person, type Relation } from './family.ts'

const TABLES = { en, vi } as const
type RelationKey = Extract<keyof typeof en, `rel${string}`>

interface Line {
  readonly key: RelationKey
  readonly vars?: Readonly<Record<string, string>>
}

/** Nội for a son's child, ngoại for a daughter's (the English text is the same for both). */
const viaParent = (parent: Person | undefined, viaSon: RelationKey, viaDaughter: RelationKey): Line | null =>
  parent ? { key: parent.relation === 'son' ? viaSon : viaDaughter, vars: { parent: parent.name } } : null

const viaPartner = (partner: Person | undefined, alone: RelationKey, of: RelationKey): Line =>
  partner ? { key: of, vars: { partner: partner.name } } : { key: alone }

/** Each relation's line, as new data rather than new branches. `other` uses its own label. */
const LINES: Readonly<Record<Exclude<Relation, 'other'>, (p: Person, f: Family) => Line | null>> = {
  son: () => ({ key: 'relSon' }),
  daughter: () => ({ key: 'relDaughter' }),
  grandson: (p, f) => viaParent(personById(f, p.parent), 'relGrandsonViaSon', 'relGrandsonViaDaughter'),
  granddaughter: (p, f) => viaParent(personById(f, p.parent), 'relGranddaughterViaSon', 'relGranddaughterViaDaughter'),
  'son-in-law': (p, f) => viaPartner(personById(f, p.partner), 'relSonInLaw', 'relSonInLawOf'),
  'daughter-in-law': (p, f) => viaPartner(personById(f, p.partner), 'relDaughterInLaw', 'relDaughterInLawOf'),
}

const fill = (s: string, vars: Readonly<Record<string, string>>) => s.replace(/\{\{(\w+)\}\}/g, (all, name: string) => vars[name] ?? all)

/** The line under a person's name ("Cháu nội, con của Minh"), or '' to show the name only. */
export function relationText(person: Person, family: Family, lang: Language): string {
  if (person.relation === null) return ''
  if (person.relation === 'other') return person.label ? (person.label[lang] ?? person.label[lang === 'en' ? 'vi' : 'en'] ?? '') : ''
  const line = LINES[person.relation](person, family)
  return line ? fill(TABLES[lang][line.key], line.vars ?? {}) : ''
}
