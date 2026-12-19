import { describe, expect, it } from 'vitest'
import { cornerIndex, faceName } from './faceText.ts'
import { readOptions } from './options.ts'
import { t } from './strings.ts'
import type { Face } from '../core/tiles.ts'

describe('t', () => {
  it('fills {{name}} placeholders and leaves unknown ones', () => {
    expect(t('left', { n: 12 })).toBe('12 tiles left')
    expect(t('pairs')).toBe('{{n}} pairs to play')
  })
})

describe('face text', () => {
  it('gives the corner index for suits, winds and bonus tiles, none for dragons', () => {
    const faces: Face[] = ['d3', 'c9', 'wE', 'wN', 'f2', 's4', 'rR']
    expect(faces.map(cornerIndex)).toEqual(['3', '9', 'E', 'N', '2', '4', ''])
  })

  it('names tiles', () => {
    expect(faceName('b3')).toBe('3 Bamboo')
    expect(faceName('wS')).toBe('South')
    expect(faceName('rG')).toBe('Dragons: Green')
    expect(faceName('f3')).toBe('Flowers: Chrysanthemum')
    expect(faceName('s1')).toBe('Seasons: Spring')
  })
})

describe('readOptions', () => {
  it('reads the layout and seed, defaulting to a random Easy game', () => {
    expect(readOptions('')).toEqual({ layout: 'easy', seed: null })
    expect(readOptions('?layout=turtle&seed=42')).toEqual({ layout: 'turtle', seed: 42 })
    expect(readOptions('?layout=toString&seed=-1')).toEqual({ layout: 'easy', seed: null })
    expect(readOptions('?layout=medium&seed=1e9')).toEqual({ layout: 'medium', seed: null })
  })
})
