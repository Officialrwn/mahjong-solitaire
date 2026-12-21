import { describe, expect, it } from 'vitest'
import { MAX_NAME, MAX_PEOPLE, RELATIONS, parseFamily, type Family } from './family.ts'
import { relationText } from './relationText.ts'

const SAMPLE = {
  version: 1,
  people: [
    { id: 'minh', name: 'Minh', relation: 'son', photo: 'minh.jpg' },
    { id: 'lan', name: 'Lan', relation: 'daughter', photo: 'lan.jpg' },
    { id: 'bao', name: 'Bảo', relation: 'grandson', parent: 'minh', photo: 'bao.jpg' },
    { id: 'an', name: 'An', relation: 'granddaughter', parent: 'lan', photo: 'an.png' },
    { id: 'hoa', name: 'Hoa', relation: 'daughter-in-law', partner: 'minh', photo: 'hoa.jpg' },
    { id: 'tuan', name: 'Tuấn', relation: 'son-in-law', partner: 'lan' },
    { id: 'co-ba', name: 'Cô Ba', relation: 'other', label: { en: 'Your niece', vi: 'Cháu gái' }, photo: 'coba.webp' },
  ],
}

const parse = (v: unknown) => parseFamily(v)
const family = (v: unknown): Family => {
  const out = parseFamily(v).family
  if (!out) throw new Error('no family')
  return out
}
const one = (person: Record<string, unknown>, extra: readonly Record<string, unknown>[] = []) =>
  parse({ version: 1, people: [...extra, person] })
const MINH = { id: 'minh', name: 'Minh', relation: 'son' }

describe('parseFamily', () => {
  it('reads a valid family with every relation, and no warnings', () => {
    const out = parse(SAMPLE)
    expect(out.warnings).toEqual([])
    expect(out.family?.people.map((p) => p.relation)).toEqual(['son', 'daughter', 'grandson', 'granddaughter', 'daughter-in-law', 'son-in-law', 'other'])
    expect(new Set(out.family?.people.map((p) => p.relation))).toEqual(new Set(RELATIONS))
    expect(out.family?.people[2]).toEqual({ id: 'bao', name: 'Bảo', relation: 'grandson', parent: 'minh', partner: null, label: null, photo: 'bao.jpg' })
    expect(out.family?.people[5]?.photo).toBeNull()
    expect(out.family?.people[6]?.label).toEqual({ en: 'Your niece', vi: 'Cháu gái' })
  })

  it('gives no family for another shape or version', () => {
    for (const v of [null, [], 'x', {}, { version: 2, people: [] }, { version: '1', people: [] }, { version: 1 }, { version: 1, people: {} }]) {
      const out = parse(v)
      expect(out.family).toBeNull()
      expect(out.warnings.length).toBe(1)
    }
  })

  it('keeps the first people up to the cap, with a warning, when there are more', () => {
    const many = Array.from({ length: MAX_PEOPLE + 2 }, (_, i) => ({ id: `p${i}`, name: `P${i}`, relation: 'son' }))
    const over = parse({ version: 1, people: many })
    expect(over.family?.people.map((p) => p.id)).toEqual(many.slice(0, MAX_PEOPLE).map((p) => p.id))
    expect(over.warnings).toEqual([`family.json has ${MAX_PEOPLE + 2} people; only the first ${MAX_PEOPLE} are used`])
    const full = parse({ version: 1, people: many.slice(2) })
    expect(full.family?.people).toHaveLength(MAX_PEOPLE)
    expect(full.warnings).toEqual([])
  })

  it('shows a grandchild with a missing or wrong parent with the name only', () => {
    for (const parent of [undefined, 'nobody', 'hoa', 'bao', 7]) {
      const out = parse({ version: 1, people: [MINH, { id: 'hoa', name: 'Hoa', relation: 'daughter-in-law' }, { id: 'bao', name: 'Bảo', relation: 'grandson', parent }] })
      expect(out.family?.people[2]).toMatchObject({ id: 'bao', name: 'Bảo', relation: null, parent: null })
      expect(out.warnings.join()).toContain('bao: "parent"')
    }
  })

  it('shows an unknown relation with the name only', () => {
    for (const relation of ['cousin', undefined, 3, 'Son']) {
      const out = one({ id: 'x', name: 'X', relation })
      expect(out.family?.people[0]).toMatchObject({ id: 'x', name: 'X', relation: null })
      expect(out.warnings).toHaveLength(1)
    }
  })

  it('drops a partner that is not a son or daughter', () => {
    const out = one({ id: 'hoa', name: 'Hoa', relation: 'daughter-in-law', partner: 'ghost' }, [MINH])
    expect(out.family?.people[1]).toMatchObject({ relation: 'daughter-in-law', partner: null })
    expect(out.warnings).toHaveLength(1)
  })

  it('refuses a photo with a path, "..", or not an image name, and keeps the person', () => {
    for (const photo of ['../secret.jpg', '..jpg', 'a/b.jpg', 'a\\b.jpg', '/etc/x.png', '.hidden.jpg', 'x.html', 'x', 'a..b.jpg', 'x.jpg\n', 5, `${'a'.repeat(100)}.jpg`]) {
      const out = one({ ...MINH, photo })
      expect(out.family?.people[0]?.photo, String(photo)).toBeNull()
      expect(out.warnings).toHaveLength(1)
    }
    expect(one({ ...MINH, photo: 'Minh 2024.JPEG' }).family?.people[0]?.photo).toBe('Minh 2024.JPEG')
    expect(one({ ...MINH, photo: null }).warnings).toEqual([])
  })

  it('skips the second person with a used id', () => {
    const out = parse({ version: 1, people: [MINH, { id: 'minh', name: 'Minh 2', relation: 'son' }] })
    expect(out.family?.people.map((p) => p.name)).toEqual(['Minh'])
    expect(out.warnings).toHaveLength(1)
  })

  it('skips people with a bad id or name, and caps names', () => {
    const bad = [5, null, { name: 'No id' }, { id: '', name: 'X' }, { id: 'a b', name: 'X' }, { id: 'x', name: '  ' }, { id: 'y', name: 'N'.repeat(MAX_NAME + 1) }]
    const out = parse({ version: 1, people: [...bad, MINH] })
    expect(out.family?.people.map((p) => p.id)).toEqual(['minh'])
    expect(out.warnings).toHaveLength(bad.length)
    expect(one({ id: 'z', name: `  ${'Ằ'.repeat(MAX_NAME)} `, relation: 'son' }).family?.people[0]?.name).toBe('Ằ'.repeat(MAX_NAME))
  })

  it('never reaches the prototype through __proto__', () => {
    const v: unknown = JSON.parse('{"version":1,"__proto__":{"people":[{"id":"evil","name":"E"}]},"people":[{"id":"__proto__","name":"P","relation":"son"},{"id":"ok","name":"Ok","relation":"son","__proto__":{"photo":"x.jpg"}}]}')
    const out = parse(v)
    expect(out.family?.people.map((p) => p.id)).toEqual(['ok'])
    expect(out.family?.people[0]?.photo).toBeNull()
    expect(({} as Record<string, unknown>).people).toBeUndefined()
  })
})

describe('relationText', () => {
  const f = family(SAMPLE)
  const text = (id: string, lang: 'en' | 'vi') => {
    const p = f.people.find((x) => x.id === id)
    if (!p) throw new Error(id)
    return relationText(p, f, lang)
  }

  it('writes each relation in English', () => {
    expect(['minh', 'lan', 'bao', 'an', 'hoa', 'tuan', 'co-ba'].map((id) => text(id, 'en'))).toEqual([
      'Your son',
      'Your daughter',
      "Your grandson, Minh's son",
      "Your granddaughter, Lan's daughter",
      "Your daughter-in-law (Minh's wife)",
      "Your son-in-law (Lan's husband)",
      'Your niece',
    ])
  })

  it('writes each relation in Vietnamese, nội for a son\'s child and ngoại for a daughter\'s', () => {
    expect(['minh', 'lan', 'bao', 'an', 'hoa', 'tuan', 'co-ba'].map((id) => text(id, 'vi'))).toEqual([
      'Con trai',
      'Con gái',
      'Cháu nội, con của Minh',
      'Cháu ngoại, con của Lan',
      'Con dâu (vợ của Minh)',
      'Con rể (chồng của Lan)',
      'Cháu gái',
    ])
    const g = family({ version: 1, people: [MINH, { id: 'lan', name: 'Lan', relation: 'daughter' }, { id: 'b', name: 'B', relation: 'grandson', parent: 'lan' }, { id: 'v', name: 'V', relation: 'granddaughter', parent: 'minh' }] })
    expect(g.people.slice(2).map((p) => relationText(p, g, 'vi'))).toEqual(['Cháu ngoại, con của Lan', 'Cháu nội, con của Minh'])
  })

  it('leaves out a missing partner, and falls back to the other language or nothing for other', () => {
    const g = family({
      version: 1,
      people: [
        { id: 'r', name: 'R', relation: 'son-in-law' },
        { id: 'o1', name: 'O1', relation: 'other', label: { en: 'Neighbour' } },
        { id: 'o2', name: 'O2', relation: 'other' },
        { id: 'u', name: 'U', relation: 'cousin' },
      ],
    })
    expect(g.people.map((p) => relationText(p, g, 'en'))).toEqual(['Your son-in-law', 'Neighbour', '', ''])
    expect(g.people.map((p) => relationText(p, g, 'vi'))).toEqual(['Con rể', 'Neighbour', '', ''])
  })
})
