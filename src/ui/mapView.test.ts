import { describe, expect, it } from 'vitest'
import { mapView, PATH_WIDTH } from './mapView.ts'

const NODE = 56
const view = mapView(new Map([[1, 3], [2, 1], [4, 2]]))

describe('mapView', () => {
  it('goes from the bottom up, inside the path, without two levels touching', () => {
    expect(view.nodes).toHaveLength(50)
    view.nodes.forEach((n, i) => {
      const before = view.nodes[i - 1]
      if (before) expect(before.y - n.y).toBeGreaterThanOrEqual(NODE + 30)
      expect(n.x - NODE / 2).toBeGreaterThanOrEqual(PATH_WIDTH / 2 - 160)
      expect(n.x + NODE / 2).toBeLessThanOrEqual(PATH_WIDTH / 2 + 160)
      expect(n.y).toBeGreaterThan(NODE)
      expect(n.y).toBeLessThan(view.height - NODE)
    })
  })

  it('marks finished levels, the current one and the locked ones', () => {
    expect(view.nodes.slice(0, 6).map((n) => [n.state, n.stars])).toEqual([['finished', 3], ['finished', 1], ['finished', 0], ['finished', 2], ['now', 0], ['locked', 0]])
    expect(view.nodes.filter((n) => n.hard).map((n) => n.level)).toEqual([5, 10, 15, 20, 25, 30, 35, 40, 45, 50])
  })

  it('has a heading below the first level of each chapter, above the last one of the chapter before', () => {
    expect(view.chapters.map((c) => [c.from, c.to, c.layout])).toEqual([[1, 10, 'hard2'], [11, 20, 'bridge'], [21, 30, 'block'], [31, 40, 'ring'], [41, 50, 'valley']])
    for (const c of view.chapters) {
      expect(c.y).toBeGreaterThan((view.nodes[c.from - 1]?.y ?? 0) + NODE / 2)
      expect(c.y + 30).toBeLessThan((view.nodes[c.from - 2]?.y ?? view.height + NODE) - NODE / 2)
    }
  })

  it('grows by a chapter once the 50 are done', () => {
    const more = mapView(new Map(Array.from({ length: 50 }, (_, i) => [i + 1, 3])))
    expect(more.nodes).toHaveLength(60)
    expect(more.chapters.at(-1)).toMatchObject({ from: 51, to: 60, layout: 'hard2' })
  })
})
