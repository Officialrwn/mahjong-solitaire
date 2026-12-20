import { describe, expect, it } from 'vitest'
import { loadFamily, photoUrl, warmFamily } from './familyLoader.ts'
import { MAX_FAMILY_CHARS } from './core/family.ts'
import { familyFolder, urlUnder } from './core/familyPath.ts'

const answer = (status: number, body: string) => async () => ({ ok: status >= 200 && status < 300, status, text: async () => body })
const FAMILY = JSON.stringify({ version: 1, people: [{ id: 'minh', name: 'Minh', relation: 'son', photo: 'minh 1.jpg' }, { id: 'tu', name: 'Tú', relation: 'cousin' }] })

describe('loadFamily', () => {
  it('reads the family from the folder, revalidating, and warns about each problem in it', async () => {
    const asked: [string, RequestInit | undefined][] = []
    const warnings: string[] = []
    const family = await loadFamily(
      async (url, init) => {
        asked.push([url, init])
        return answer(200, FAMILY)()
      },
      '/game/family/',
      (w) => warnings.push(w),
    )
    expect(asked).toEqual([['/game/family/family.json', { cache: 'no-cache' }]])
    expect(family?.people.map((p) => p.name)).toEqual(['Minh', 'Tú'])
    expect(warnings).toEqual(['family.json: tu: unknown "relation"; shown with the name only'])
  })

  it('is null, with one warning, when the file is missing, broken, huge, not a family or the network fails', async () => {
    const cases = [
      answer(404, ''),
      answer(200, '<!doctype html><html>'),
      answer(200, '{"version":1,"people":['),
      answer(200, ' '.repeat(MAX_FAMILY_CHARS + 1)),
      answer(200, '{"version":2,"people":[]}'),
      async () => {
        throw new TypeError('Failed to fetch')
      },
    ]
    for (const fetchFn of cases) {
      const warnings: string[] = []
      expect(await loadFamily(fetchFn, 'family/', (w) => warnings.push(w))).toBeNull()
      expect(warnings).toHaveLength(1)
    }
  })
})

describe('family folder', () => {
  it('defaults to family/ and takes plain relative folders only', () => {
    expect(familyFolder(undefined)).toBe('family/')
    expect(familyFolder('')).toBe('family/')
    expect(familyFolder('photos-8f3k2')).toBe('photos-8f3k2/')
    expect(familyFolder('./a/b.c/')).toBe('a/b.c/')
    for (const bad of ['/family/', '../family/', 'a/../b', 'https://x.y/', 'a//b', 'a\\b', '.hidden/', 'a b']) {
      expect(() => familyFolder(bad), bad).toThrow(/FAMILY_PATH/)
    }
  })

  it('matches only URLs right under the folder for the service worker', () => {
    const json = urlUnder('/game/family/', 'family\\.json')
    expect(json.test('https://example.org/game/family/family.json')).toBe(true)
    expect(json.test('https://example.org/game/family/family.json?x=1')).toBe(true)
    expect(json.test('https://example.org/other/game/family/family.json')).toBe(false)
    expect(json.test('https://example.org/game/family/familyXjson')).toBe(false)
    const photo = urlUnder('/family/', '[^/?]+\\.(jpe?g|png|webp|gif|avif)', 'i')
    expect(photo.test('http://127.0.0.1:4173/family/minh%201.JPG')).toBe(true)
    expect(photo.test('http://127.0.0.1:4173/family/sub/minh.jpg')).toBe(false)
    expect(photo.test('http://127.0.0.1:4173/assets/index.png')).toBe(false)
  })

  it('encodes photo names and warms the json and every photo', async () => {
    expect(photoUrl('family/', 'minh 1.jpg')).toBe('family/minh%201.jpg')
    const asked: string[] = []
    const family = await loadFamily(answer(200, FAMILY), 'f/', () => {})
    if (!family) throw new Error('no family')
    await warmFamily(async (url) => {
      asked.push(url)
      return answer(200, '')()
    }, 'f/', family)
    expect(asked).toEqual(['f/family.json', 'f/minh%201.jpg'])
  })
})
