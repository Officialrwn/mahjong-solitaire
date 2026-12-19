import i18next, { type i18n } from 'i18next'
import { useCallback } from 'react'
import { initReactI18next, useTranslation } from 'react-i18next'
import en from './en.json'
import vi from './vi.json'

export type Language = 'en' | 'vi'
export const LANGUAGES: readonly Language[] = ['en', 'vi']

type EnKey = keyof typeof en
type PluralBase<K> = K extends `${infer B}_one` ? B : never
export type StringKey = Exclude<EnKey, `${string}_one` | `${string}_other`> | PluralBase<EnKey>
export type Vars = Readonly<Record<string, string | number>>
/** Text for a key (its plural form by `vars.count`), with each {{name}} filled from `vars`. */
export type Translate = (key: StringKey, vars?: Vars) => string

export const isStringKey = (key: string): key is StringKey => Object.hasOwn(en, key)
export const isLanguage = (v: string | null): v is Language => v === 'en' || v === 'vi'

/** A ready i18next instance (resources are bundled, so it initialises synchronously). */
export function createI18n(lng: Language): i18n {
  const instance = i18next.createInstance()
  void instance.use(initReactI18next).init({
    resources: { en: { translation: en }, vi: { translation: vi } },
    lng,
    fallbackLng: 'en',
    initAsync: false,
    interpolation: { escapeValue: false },
  })
  return instance
}

/** The current language's `t`, narrowed to known keys; components re-render when the language changes. */
export function useT(): Translate {
  const { t } = useTranslation()
  return useCallback((key: StringKey, vars: Vars = {}) => t(key, vars), [t])
}
