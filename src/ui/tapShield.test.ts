import { describe, expect, it } from 'vitest'
import { shieldAt } from './tapShield.ts'

const bar = { left: 0, top: 600, right: 390, bottom: 660 }
const map = { left: 0, top: 0, right: 390, bottom: 580 }

describe('shieldAt', () => {
  it('covers 40 px around the spot', () => {
    expect(shieldAt({ x: 200, y: 300 }, [bar, map])).toEqual({ left: 160, top: 260, right: 240, bottom: 340 })
  })

  it('stays within the part of the screen under the spot, so it never reaches a tile above the button bar', () => {
    expect(shieldAt({ x: 20, y: 610 }, [map, bar])).toEqual({ left: 0, top: 600, right: 60, bottom: 650 })
  })

  it('is not there where no such part is: on the tiles', () => {
    expect(shieldAt({ x: 200, y: 590 }, [bar, map])).toBeNull()
    expect(shieldAt({ x: 200, y: 300 }, [])).toBeNull()
  })
})
