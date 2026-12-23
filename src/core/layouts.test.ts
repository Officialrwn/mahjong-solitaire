import { describe, expect, it } from 'vitest'
import { LAYOUTS, isLayoutId, successorOf } from './layouts.ts'

const EXPECTED = [
  ['easy2', 36, [20, 10, 6], ['1221', '1331', '1331', '1331', '1221']],
  ['medium2', 72, [30, 26, 14, 2], ['12321', '23332', '23432', '23432', '23332', '12321']],
  ['hard2', 144, [42, 42, 34, 20, 6], ['234432', '234432', '345543', '345543', '345543', '234432', '234432']],
  ['bridge', 144, [42, 42, 34, 20, 6], ['345543', '234432', '234432', '345543', '234432', '234432', '345543']],
  ['block', 144, [42, 42, 42, 18], ['343343', '343343', '343343', '444444', '343343', '343343', '343343']],
  ['ring', 144, [42, 42, 38, 22], ['444444', '433334', '433334', '422224', '433334', '433334', '444444']],
  ['valley', 144, [42, 42, 30, 22, 8], ['543345', '543345', '422224', '422224', '422224', '543345', '543345']],
] as const

describe('layouts', () => {
  it.each(EXPECTED)('%s has %i tiles, all at unique positions, with %j per layer', (id, count, perLayer) => {
    const layout = LAYOUTS[id]
    expect(layout).toHaveLength(count)
    expect(new Set(layout.map((p) => `${p.x},${p.y},${p.layer}`)).size).toBe(count)
    expect(perLayer.map((_, l) => layout.filter((p) => p.layer === l).length)).toEqual(perLayer)
  })

  it.each(EXPECTED)('%s has its stacks exactly on top of each other, as high as approved', (id, _count, _perLayer, rows) => {
    const at = (x: number, y: number) => LAYOUTS[id].filter((p) => p.x === x * 2 && p.y === y * 2).map((p) => p.layer)
    rows.forEach((row, y) => [...row].forEach((height, x) => expect(at(x, y)).toEqual([0, 1, 2, 3, 4].slice(0, Number(height)))))
  })
})

describe('earlier layouts', () => {
  it('are no longer layouts, and map to the one of the same difficulty', () => {
    expect(['easy', 'medium', 'turtle'].map(isLayoutId)).toEqual([false, false, false])
    expect(['easy', 'medium', 'turtle'].map(successorOf)).toEqual(['easy2', 'medium2', 'hard2'])
  })

  it('map nothing else', () => {
    for (const v of ['easy2', 'pyramid', 'toString', '__proto__', '', null, undefined, 3, ['easy'], {}]) expect(successorOf(v)).toBeNull()
  })
})
