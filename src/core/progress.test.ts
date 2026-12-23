import { describe, expect, it } from 'vitest'
import { restart, shuffle, undo } from './game.ts'
import { levelGame } from './levels.ts'
import { chapterDone, currentLevel, levelsShown, mergeBest, starsFor, starsSoFar } from './progress.ts'
import { seededRng } from './rng.ts'

const upTo = (n: number) => new Map(Array.from({ length: n }, (_, i) => [i + 1, 2]))

describe('stars', () => {
  it('one for the win, one without a shuffle, one for 3 hints or fewer', () => {
    expect(starsFor({ shufflesUsed: 0, hintsUsed: 3 })).toEqual({ noShuffle: true, fewHints: true, count: 3 })
    expect(starsFor({ shufflesUsed: 0, hintsUsed: 4 })).toEqual({ noShuffle: true, fewHints: false, count: 2 })
    expect(starsFor({ shufflesUsed: 2, hintsUsed: 4 }).count).toBe(1)
  })

  it('an undone shuffle still counts, and a restart begins again', () => {
    const undone = undo(shuffle(levelGame(1), seededRng(1)).state).state
    expect(undone.history).toEqual([])
    expect(starsFor(undone).noShuffle).toBe(false)
    expect(restart(undone)).toMatchObject({ level: 1, shufflesUsed: 0, hintsUsed: 0 })
  })
})

describe('progress', () => {
  it('merges by best stars, and is the same map when nothing is better', () => {
    const a = new Map([[1, 3], [2, 1]])
    expect(mergeBest(a, new Map([[1, 2], [2, 2], [3, 1]]))).toEqual(new Map([[1, 3], [2, 2], [3, 1]]))
    expect(mergeBest(a, new Map([[1, 3]]))).toBe(a)
  })

  it('opens the level after the highest finished one', () => {
    expect(currentLevel(new Map())).toBe(1)
    expect(currentLevel(upTo(7))).toBe(8)
    expect(currentLevel(new Map([[1, 3], [3, 1]]))).toBe(4)
    expect(currentLevel(upTo(999))).toBe(999)
  })

  it('shows 50 levels, then ten more at a time', () => {
    expect([0, 48, 49, 50, 59, 60].map((n) => levelsShown(upTo(n)))).toEqual([50, 50, 50, 60, 60, 70])
  })

  it('counts stars and the levels done on this board', () => {
    expect(starsSoFar(upTo(4))).toBe(8)
    expect([0, 1, 8, 10, 11, 50].map((n) => chapterDone(upTo(n)))).toEqual([0, 1, 8, 10, 1, 10])
  })
})
