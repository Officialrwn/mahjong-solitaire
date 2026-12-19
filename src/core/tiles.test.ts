import { describe, expect, it } from 'vitest'
import { ALL_FACES, facesMatch, matchGroup, pickPairs } from './tiles.ts'
import { seededRng } from './rng.ts'

describe('tiles', () => {
  it('has 42 distinct faces', () => {
    expect(new Set(ALL_FACES).size).toBe(42)
  })

  it('matches any flower with any flower and any season with any season', () => {
    expect(facesMatch('f1', 'f4')).toBe(true)
    expect(facesMatch('s2', 's3')).toBe(true)
    expect(facesMatch('f1', 's1')).toBe(false)
    expect(facesMatch('d1', 'd1')).toBe(true)
    expect(facesMatch('d1', 'd2')).toBe(false)
    expect(facesMatch('b1', 'c1')).toBe(false)
    expect(matchGroup('wE')).toBe('wE')
  })

  it('picks the full 144-tile set for 72 pairs', () => {
    const faces = pickPairs(72, seededRng(1)).flat()
    expect(faces).toHaveLength(144)
    const count = (f: string) => faces.filter((x) => x === f).length
    for (const f of ALL_FACES) expect(count(f)).toBe(f[0] === 'f' || f[0] === 's' ? 1 : 4)
  })

  it.each([18, 36])('picks %i matching pairs with no basic pair twice', (n) => {
    const pairs = pickPairs(n, seededRng(n))
    expect(pairs).toHaveLength(n)
    for (const [a, b] of pairs) expect(facesMatch(a, b)).toBe(true)
    expect(new Set(pairs.map(([a]) => matchGroup(a))).size).toBe(n)
  })
})
