import { describe, expect, it } from 'vitest'
import { EMPTY_PROGRESS, EMPTY_ROTATION, addMet, isCardMatch, nextPerson, parseProgress, type Rotation } from './cards.ts'
import { seededRng } from './rng.ts'

describe('isCardMatch', () => {
  it('is every 5th match and the last pair', () => {
    const easy = Array.from({ length: 18 }, (_, i) => i + 1).filter((n) => isCardMatch(n, 18 - n))
    expect(easy).toEqual([5, 10, 15, 18])
    expect(Array.from({ length: 36 }, (_, i) => i + 1).filter((n) => isCardMatch(n, 36 - n))).toHaveLength(8)
    expect(Array.from({ length: 72 }, (_, i) => i + 1).filter((n) => isCardMatch(n, 72 - n))).toHaveLength(15)
    expect(isCardMatch(20, 0)).toBe(true)
    expect(isCardMatch(0, 0)).toBe(false)
  })
})

/** Draws n people in a row, carrying the rotation along. */
function draw(n: number, ids: readonly string[], seed: number, start: Rotation = EMPTY_ROTATION) {
  const rng = seededRng(seed)
  let rotation = start
  const out: string[] = []
  for (let i = 0; i < n; i++) {
    const next = nextPerson(rotation, ids, rng)
    if (!next) throw new Error('nobody')
    out.push(next.id)
    rotation = next.rotation
  }
  return { out, rotation }
}

describe('nextPerson', () => {
  const ids = ['a', 'b', 'c', 'd', 'e']

  it('shows nobody twice until everyone has been shown, round after round', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const { out } = draw(20, ids, seed)
      for (let r = 0; r < 4; r++) expect(new Set(out.slice(r * 5, r * 5 + 5)).size).toBe(5)
      for (let i = 1; i < out.length; i++) expect(out[i]).not.toBe(out[i - 1])
    }
  })

  it('carries on across games through the saved rotation', () => {
    const first = draw(3, ids, 5)
    const saved = parseProgress(JSON.parse(JSON.stringify({ rotation: first.rotation, met: [] })))
    const second = draw(2, ids, 9, saved.rotation)
    expect(new Set([...first.out, ...second.out]).size).toBe(5)
  })

  it('forgets people no longer in the family and takes in new ones', () => {
    const next = nextPerson({ shown: ['a', 'gone', 'b'] }, ['a', 'b', 'new'], seededRng(1))
    expect(next).toEqual({ id: 'new', rotation: { shown: ['a', 'b', 'new'] } })
  })

  it('handles one person and an empty family', () => {
    expect(draw(3, ['solo'], 1).out).toEqual(['solo', 'solo', 'solo'])
    expect(nextPerson(EMPTY_ROTATION, [], seededRng(1))).toBeNull()
  })
})

describe('card progress', () => {
  it('adds each person to this game once', () => {
    expect(addMet(addMet(addMet([], 'a'), 'b'), 'a')).toEqual(['a', 'b'])
  })

  it('reads saved progress, falling back to empty for bad shapes', () => {
    expect(parseProgress({ rotation: { shown: ['a', 'b', 'a', 3] }, met: ['b'] })).toEqual({ rotation: { shown: ['a', 'b'] }, met: ['b'] })
    for (const v of [null, 'x', [], { rotation: 'x', met: 'y' }, { rotation: { shown: Array(51).fill('a') } }]) {
      expect(parseProgress(v)).toEqual(EMPTY_PROGRESS)
    }
  })
})
