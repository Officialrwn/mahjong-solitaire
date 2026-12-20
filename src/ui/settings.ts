import type { Language } from '../i18n/index.ts'

export type TableColour = 'green' | 'blue' | 'light'
export const TABLE_COLOURS: readonly TableColour[] = ['green', 'blue', 'light']

/** Player settings, editable in the Settings sheet (phase 5 saves them). */
export interface Settings {
  readonly language: Language
  readonly sound: boolean
  readonly highlightFree: boolean
  readonly bigNumbers: boolean
  readonly table: TableColour
  readonly timer: boolean
}

export type Switch = 'sound' | 'highlightFree' | 'bigNumbers' | 'timer'

export type SettingsAction =
  | { readonly type: 'toggle'; readonly key: Switch }
  | { readonly type: 'language'; readonly value: Language }
  | { readonly type: 'table'; readonly value: TableColour }

export const DEFAULT_SETTINGS: Settings = {
  language: 'en',
  sound: true,
  highlightFree: true,
  bigNumbers: false,
  table: 'green',
  timer: false,
}

export function settingsReducer(s: Settings, action: SettingsAction): Settings {
  switch (action.type) {
    case 'toggle':
      return { ...s, [action.key]: !s[action.key] }
    case 'language':
      return s.language === action.value ? s : { ...s, language: action.value }
    case 'table':
      return s.table === action.value ? s : { ...s, table: action.value }
  }
}
