import { describe, expect, it } from 'vitest'
import en from './en.json'
import vi from './vi.json'
import { createI18n } from './index.ts'

const base = (key: string) => key.replace(/_(one|other)$/, '')
const placeholders = (s: string) => [...s.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort()
const TABLES: Record<string, Record<string, string>> = { en, vi }

describe('string tables', () => {
  it('have the same keys, plural suffixes aside', () => {
    expect([...new Set(Object.keys(vi).map(base))].sort()).toEqual([...new Set(Object.keys(en).map(base))].sort())
  })

  it('use _one and _other in English and only _other in Vietnamese', () => {
    const plurals = Object.keys(en).filter((k) => k.endsWith('_one')).map(base)
    expect(plurals).toEqual(['pairs', 'toBoard', 'pairsShort', 'newVersion'])
    for (const p of plurals) {
      expect(Object.hasOwn(en, `${p}_other`)).toBe(true)
      expect(Object.hasOwn(vi, `${p}_other`)).toBe(true)
      expect(Object.hasOwn(vi, `${p}_one`)).toBe(false)
    }
  })

  it('have no empty values, no em-dashes and the same placeholders', () => {
    for (const [lang, table] of Object.entries(TABLES)) {
      for (const [key, value] of Object.entries(table)) {
        expect(value.trim(), `${lang}.${key}`).not.toBe('')
        expect(value, `${lang}.${key}`).not.toContain('—')
        const other = lang === 'en' ? vi : en
        const twin = (other as Record<string, string>)[key] ?? (other as Record<string, string>)[`${base(key)}_other`]
        expect(placeholders(value), `${lang}.${key}`).toEqual(placeholders(twin ?? ''))
      }
    }
  })
})

describe('createI18n', () => {
  it('translates with plurals and placeholders in both languages', () => {
    const i18n = createI18n('en')
    expect(i18n.t('pairs', { count: 1 })).toBe('1 pair to play')
    expect(i18n.t('pairs', { count: 3 })).toBe('3 pairs to play')
    expect(i18n.t('left', { n: 12 })).toBe('12 tiles left')
    void i18n.changeLanguage('vi')
    expect(i18n.t('pairs', { count: 1 })).toBe('1 cặp có thể ghép')
    expect(i18n.t('left', { n: 12 })).toBe('Còn 12 quân')
  })
})
