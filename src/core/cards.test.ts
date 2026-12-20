import { describe, expect, it } from 'vitest'
import { EMPTY_PROGRESS, EMPTY_ROTATION, addMet, cardOnMatch, gameKey, isCardMatch, metFor, nextPerson, parseProgress, type Rotation } from './cards.ts'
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
  it('keeps this game\'s people only for the same deal', () => {
    const key = gameKey('easy', ['d1', 'd2'])
    expect(key).toBe(gameKey('easy', ['d1', 'd2']))
    expect(key).not.toBe(gameKey('easy', ['d2', 'd1']))
    expect(key).not.toBe(gameKey('medium', ['d1', 'd2']))
    const progress = { rotation: EMPTY_ROTATION, game: key, met: ['a'], lastCard: 5 }
    expect(metFor(progress, key)).toEqual(['a'])
    expect(metFor(progress, gameKey('easy', ['d3']))).toEqual([])
  })

  it('adds each person to this game once', () => {
    expect(addMet(addMet(addMet([], 'a'), 'b'), 'a')).toEqual(['a', 'b'])
  })

  it('reads saved progress, falling back to empty for bad shapes', () => {
    expect(parseProgress({ rotation: { shown: ['a', 'b', 'a', 3] }, game: 'g', met: ['b'], lastCard: 10 })).toEqual({ rotation: { shown: ['a', 'b'] }, game: 'g', met: ['b'], lastCard: 10 })
    expect(parseProgress({ rotation: { shown: ['a'] }, game: 'g', met: ['a'] })).toEqual({ rotation: { shown: ['a'] }, game: 'g', met: ['a'], lastCard: 0 })
    for (const v of [null, 'x', [], { rotation: 'x', met: 'y' }, { rotation: { shown: Array(51).fill('a') } }, { game: 'x'.repeat(65) }, { lastCard: -1 }, { lastCard: 1.5 }, { lastCard: '5' }]) {
      expect(parseProgress(v)).toEqual(EMPTY_PROGRESS)
    }
  })
})

describe('cardOnMatch', () => {
  const ids = ['a', 'b', 'c']

  it('brings a card on the 5th match and the last pair only, moving the rotation on', () => {
    expect(cardOnMatch(EMPTY_PROGRESS, 'g1', ids, 4, 14, seededRng(1))).toBeNull()
    const first = cardOnMatch(EMPTY_PROGRESS, 'g1', ids, 5, 13, seededRng(1))
    expect(first?.progress).toEqual({ rotation: { shown: [first?.id] }, game: 'g1', met: [first?.id], lastCard: 5 })
    const last = first && cardOnMatch(first.progress, 'g1', ids, 18, 0, seededRng(2))
    expect(last?.progress.met).toEqual([first?.id, last?.id])
    expect(last?.id).not.toBe(first?.id)
  })

  it('starts this game\'s list afresh for another deal but keeps the rotation', () => {
    const before = { rotation: { shown: ['a', 'b'] }, game: 'old', met: ['a', 'b'], lastCard: 10 }
    expect(cardOnMatch(before, 'new', ids, 5, 13, seededRng(1))).toEqual({ id: 'c', progress: { rotation: { shown: ['a', 'b', 'c'] }, game: 'new', met: ['c'], lastCard: 5 } })
  })

  it('brings one card per match number in a game: undo and match again brings none', () => {
    const first = cardOnMatch(EMPTY_PROGRESS, 'g1', ids, 5, 13, seededRng(1))
    if (!first) throw new Error('no card')
    expect(cardOnMatch(first.progress, 'g1', ids, 5, 13, seededRng(2))).toBeNull()
    expect(cardOnMatch(first.progress, 'g1', ids, 10, 8, seededRng(2))?.progress.lastCard).toBe(10)
    expect(cardOnMatch(first.progress, 'g2', ids, 5, 13, seededRng(2))).not.toBeNull()
  })

  it('brings no card without a family', () => {
    expect(cardOnMatch(EMPTY_PROGRESS, 'g', [], 5, 13, seededRng(1))).toBeNull()
  })
})
