import { field, isRecord, listOf, type JsonRecord } from './json.ts'

/** How a person is related to the player; the game turns it into the line under the name. */
export type Relation = 'son' | 'daughter' | 'grandson' | 'granddaughter' | 'son-in-law' | 'daughter-in-law' | 'other'
export const RELATIONS: readonly Relation[] = ['son', 'daughter', 'grandson', 'granddaughter', 'son-in-law', 'daughter-in-law', 'other']

/** A person from family.json, checked. A null relation shows the name only. */
export interface Person {
  readonly id: string
  readonly name: string
  readonly relation: Relation | null
  /** A son's or daughter's id: set only for a grandchild, and always valid. */
  readonly parent: string | null
  /** A son's or daughter's id: set only for an in-law, and always valid. */
  readonly partner: string | null
  /** The text for `other`, per language; null when not given. */
  readonly label: { readonly en: string | null; readonly vi: string | null } | null
  /** A plain file name in the family folder, or null to show the first letter. */
  readonly photo: string | null
}

export interface Family {
  readonly people: readonly Person[]
}

export interface ParsedFamily {
  /** Null when the file is not a version 1 family at all. */
  readonly family: Family | null
  /** What was wrong, for the person who set it up (console only, never shown to the player). */
  readonly warnings: readonly string[]
}

export const FAMILY_VERSION = 1
/** A family.json is a few KB; anything far bigger is not one and is not parsed. */
export const MAX_FAMILY_CHARS = 200_000
export const MAX_PEOPLE = 50
export const MAX_NAME = 40
export const MAX_LABEL = 60
export const MAX_PHOTO_NAME = 100
const ID = /^[a-z0-9][a-z0-9_-]{0,39}$/i
/** A plain image file name: no folder, no leading dot (so no `..`), no control characters. */
const PHOTO = /^[^/\\.\p{Cc}][^/\\\p{Cc}]*\.(jpe?g|png|webp|gif|avif)$/iu
const CHILD_RELATIONS: readonly (Relation | null)[] = ['son', 'daughter']
const GRANDCHILD: readonly (Relation | null)[] = ['grandson', 'granddaughter']
const IN_LAW: readonly (Relation | null)[] = ['son-in-law', 'daughter-in-law']

const isRelation = (v: unknown): v is Relation => RELATIONS.some((r) => r === v)
const length = (s: string) => [...s].length

function text(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null
  const s = v.trim()
  return s !== '' && length(s) <= max ? s : null
}

function readLabel(v: unknown): Person['label'] {
  if (!isRecord(v)) return null
  const en = text(field(v, 'en'), MAX_LABEL)
  const vi = text(field(v, 'vi'), MAX_LABEL)
  return en === null && vi === null ? null : { en, vi }
}

function readPhoto(o: JsonRecord, who: string, warn: (w: string) => void): string | null {
  const v = field(o, 'photo')
  if (v === undefined || v === null) return null
  if (typeof v === 'string' && v.length <= MAX_PHOTO_NAME && PHOTO.test(v) && !v.includes('..')) return v
  warn(`${who}: "photo" must be an image file name in the family folder (no folders or ".."); showing the first letter`)
  return null
}

/** One person as written, before parents and partners are checked against the others. */
function readPerson(v: unknown, at: number, warn: (w: string) => void): Person | null {
  const skip = (w: string): null => {
    warn(`${w}; skipped`)
    return null
  }
  if (!isRecord(v)) return skip(`people[${at}] is not an object`)
  const id = field(v, 'id')
  if (typeof id !== 'string' || !ID.test(id)) return skip(`people[${at}]: "id" must be letters, digits, - or _ (up to 40)`)
  const name = text(field(v, 'name'), MAX_NAME)
  if (name === null) return skip(`${id}: "name" must be text of 1 to ${MAX_NAME} characters`)
  const rel = field(v, 'relation')
  const relation = isRelation(rel) ? rel : null
  if (relation === null) warn(`${id}: unknown "relation"; shown with the name only`)
  const ref = (key: string) => {
    const r = field(v, key)
    return typeof r === 'string' ? r : null
  }
  return {
    id,
    name,
    relation,
    parent: GRANDCHILD.includes(relation) ? ref('parent') : null,
    partner: IN_LAW.includes(relation) ? ref('partner') : null,
    label: relation === 'other' ? readLabel(field(v, 'label')) : null,
    photo: readPhoto(v, id, warn),
  }
}

/** Grandchildren need a son or daughter as parent (else the name only); an in-law's partner is dropped if not one. */
function checkLinks(people: readonly Person[], warn: (w: string) => void): Person[] {
  const children = new Set(people.filter((p) => CHILD_RELATIONS.includes(p.relation)).map((p) => p.id))
  return people.map((p) => {
    if (GRANDCHILD.includes(p.relation) && (p.parent === null || !children.has(p.parent))) {
      warn(`${p.id}: "parent" must be the id of a son or daughter; shown with the name only`)
      return { ...p, relation: null, parent: null }
    }
    if (p.partner !== null && !children.has(p.partner)) {
      warn(`${p.id}: "partner" must be the id of a son or daughter; left out`)
      return { ...p, partner: null }
    }
    return p
  })
}

/**
 * Reads family.json (already JSON-parsed) without casts. Bad people are skipped and bad fields
 * fall back, each with a warning; past MAX_PEOPLE only the first are kept. Only a wrong shape or version gives no family.
 */
export function parseFamily(v: unknown): ParsedFamily {
  const warnings: string[] = []
  const warn = (w: string) => void warnings.push(w)
  if (!isRecord(v) || field(v, 'version') !== FAMILY_VERSION) {
    return { family: null, warnings: [`family.json must be an object with "version": ${FAMILY_VERSION}`] }
  }
  const all = listOf(field(v, 'people'), Infinity)
  if (!all) return { family: null, warnings: ['family.json needs a "people" list'] }
  if (all.length > MAX_PEOPLE) warn(`family.json has ${all.length} people; only the first ${MAX_PEOPLE} are used`)
  const list = all.slice(0, MAX_PEOPLE)
  const seen = new Set<string>()
  const people: Person[] = []
  list.forEach((item, at) => {
    const p = readPerson(item, at, warn)
    if (!p) return
    if (seen.has(p.id)) {
      warn(`${p.id}: the id is used twice; the second is skipped`)
      return
    }
    seen.add(p.id)
    people.push(p)
  })
  return { family: { people: checkLinks(people, warn) }, warnings }
}

/** A person by id. */
export const personById = (family: Family, id: string | null): Person | undefined =>
  id === null ? undefined : family.people.find((p) => p.id === id)
