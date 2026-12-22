import { describe, expect, it } from 'vitest'
import { cardName, cornerIndex, faceName } from './faceText.ts'
import { readOptions, readOverrides } from './options.ts'
import { createI18n, type Translate } from '../i18n/index.ts'
import type { Face } from '../core/tiles.ts'

const translator = (lng: 'en' | 'vi'): Translate => {
  const i18n = createI18n(lng)
  return (key, vars = {}) => i18n.t(key, vars)
}
const en = translator('en')
const vi = translator('vi')

describe('face text', () => {
  it('gives the corner index for suits, winds and bonus tiles, none for dragons', () => {
    const faces: Face[] = ['d3', 'c9', 'wE', 'wN', 'f2', 's4', 'rR']
    expect(faces.map((f) => cornerIndex(f, en))).toEqual(['3', '9', 'E', 'N', '2', '4', ''])
  })

  it('uses the Vietnamese wind letters', () => {
    const winds: Face[] = ['wE', 'wS', 'wW', 'wN']
    expect(winds.map((f) => cornerIndex(f, vi))).toEqual(['Đ', 'N', 'T', 'B'])
  })

  it('names the tile card: the tile big, the group under it for dragons, flowers and seasons', () => {
    expect(cardName('b3', en)).toEqual({ name: '3 Bamboo', group: '' })
    expect(cardName('b3', vi)).toEqual({ name: '3 Trúc', group: '' })
    expect(cardName('wW', vi)).toEqual({ name: 'Tây', group: '' })
    expect(cardName('rR', en)).toEqual({ name: 'Red', group: 'Dragons' })
    expect(cardName('f1', vi)).toEqual({ name: 'Mai', group: 'Hoa' })
    expect(cardName('s1', en)).toEqual({ name: 'Spring', group: 'Seasons' })
  })

  it('names tiles', () => {
    expect(faceName('b3', en)).toBe('3 Bamboo')
    expect(faceName('wS', en)).toBe('South')
    expect(faceName('rG', en)).toBe('Dragons: Green')
    expect(faceName('f3', en)).toBe('Flowers: Chrysanthemum')
    expect(faceName('s1', en)).toBe('Seasons: Spring')
    expect(faceName('s1', vi)).toBe('Mùa: Xuân')
  })
})

describe('readOptions', () => {
  it('reads the layout and seed, defaulting to a random Easy game', () => {
    expect(readOptions('')).toEqual({ layout: 'easy2', seed: null, board: null, language: 'en' })
    expect(readOptions('?layout=hard2&seed=42')).toEqual({ layout: 'hard2', seed: 42, board: null, language: 'en' })
    expect(readOptions('?layout=toString&seed=-1')).toMatchObject({ layout: 'easy2', seed: null })
    expect(readOptions('?layout=turtle&seed=1')).toMatchObject({ layout: 'easy2', seed: 1 })
    expect(readOptions('?layout=medium2&seed=1e9')).toMatchObject({ layout: 'medium2', seed: null })
  })

  it('reads the language and the test boards, ignoring unknown values', () => {
    expect(readOptions('?lang=vi&board=stuck')).toMatchObject({ language: 'vi', board: 'stuck' })
    expect(readOptions('?lang=fr&board=noShuffle')).toMatchObject({ language: 'en', board: 'noShuffle' })
    expect(readOptions('?board=toString')).toMatchObject({ board: null })
  })
})

describe('readOverrides', () => {
  it('flags a test game from a valid layout, seed or board, and reads the language', () => {
    expect(readOverrides('')).toEqual({ game: false, language: null })
    expect(readOverrides('?lang=vi')).toEqual({ game: false, language: 'vi' })
    expect(readOverrides('?layout=medium2')).toEqual({ game: true, language: null })
    expect(readOverrides('?seed=7&lang=en')).toEqual({ game: true, language: 'en' })
    expect(readOverrides('?board=stuck').game).toBe(true)
    expect(readOverrides('?layout=toString&seed=x&board=no&lang=fr')).toEqual({ game: false, language: null })
  })
})
