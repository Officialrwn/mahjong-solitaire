import { describe, expect, it } from 'vitest'
import { gameKey } from './cards.ts'
import { createGame, dealLayout, status } from './game.ts'
import { LAYOUTS } from './layouts.ts'
import pins from './levelPins.json'
import { chapterOf, isHard, isLevel, levelDeal, levelGame, LEVELS } from './levels.ts'
import { LEVEL_TABLE } from './levelTable.ts'
import { seededRng } from './rng.ts'
import { replay } from './testHelpers.ts'

describe('the level table', () => {
  it('has 50 levels in five chapters of ten and at least 50 more over the same boards', () => {
    expect(LEVEL_TABLE.length).toBeGreaterThanOrEqual(2 * LEVELS)
    expect([1, 10, 11, 21, 31, 41, 50].map((n) => levelDeal(n).layout)).toEqual(['hard2', 'hard2', 'bridge', 'block', 'ring', 'valley', 'valley'])
    expect(new Set(LEVEL_TABLE.slice(LEVELS).map(([layout]) => layout))).toEqual(new Set(['hard2', 'bridge', 'block', 'ring', 'valley']))
    expect(new Set(LEVEL_TABLE.map(([, seed]) => seed)).size).toBe(LEVEL_TABLE.length)
  })

  it('is within 5 points of each target, and at the hardest setting after level 50', () => {
    expect(pins).toHaveLength(LEVEL_TABLE.length)
    for (const { level, target, stuck } of pins) expect(Math.abs(stuck - target), `level ${level}`).toBeLessThanOrEqual(5)
    expect(Math.min(...pins.slice(LEVELS).map((p) => p.target))).toBe(91)
  })

  // A change in the dealing code would silently deal other levels: this fails first.
  it('still deals the measured faces, and each known solution clears its board', () => {
    for (const { level, key } of pins) {
      const { layout, seed } = levelDeal(level)
      const { faces, order } = dealLayout(layout, seededRng(seed))
      expect(gameKey(layout, faces), `level ${level}`).toBe(key)
      expect(levelGame(level)).toMatchObject({ level, layout, initialFaces: faces })
      expect(status(replay(createGame(layout, LAYOUTS[layout], faces), order)), `level ${level}`).toBe('won')
    }
  })
})

describe('levels after the table', () => {
  it('start the further deals over', () => {
    const more = LEVEL_TABLE.length - LEVELS
    expect(levelDeal(LEVELS + 1 + more)).toEqual(levelDeal(LEVELS + 1))
    expect(levelDeal(LEVELS + more)).not.toEqual(levelDeal(LEVELS))
    expect(chapterOf(999).layout).toBe('valley')
  })
})

it('knows chapters, hard levels and what is a level', () => {
  expect(chapterOf(10)).toEqual({ from: 1, to: 10, layout: 'hard2' })
  expect(chapterOf(11)).toEqual({ from: 11, to: 20, layout: 'bridge' })
  expect([4, 5, 10, 11].map(isHard)).toEqual([false, true, true, false])
  expect([0, 1, 999, 1000, 1.5, '1', null].map(isLevel)).toEqual([false, true, true, false, false, false, false])
})
