import { field, isBoolean, isRecord } from '../core/json.ts'
import { isLanguage, type Language } from '../i18n/index.ts'

export type TableColour = 'green' | 'blue' | 'light'
export const TABLE_COLOURS: readonly TableColour[] = ['green', 'blue', 'light']

/** Player settings, editable in the Settings sheet and saved on the device. */
export interface Settings {
  readonly language: Language
  readonly sound: boolean
  readonly highlightFree: boolean
  readonly bigNumbers: boolean
  readonly table: TableColour
  readonly timer: boolean
  /** Tiles fly, shake and pulse; null until the player picks: as the device asks (reduced motion). */
  readonly animations: boolean | null
}

export type Switch = 'sound' | 'highlightFree' | 'bigNumbers' | 'timer'

export type SettingsAction =
  | { readonly type: 'toggle'; readonly key: Switch }
  | { readonly type: 'animations'; readonly value: boolean }
  | { readonly type: 'language'; readonly value: Language }
  | { readonly type: 'table'; readonly value: TableColour }

export const DEFAULT_SETTINGS: Settings = {
  language: 'en',
  sound: true,
  highlightFree: true,
  bigNumbers: false,
  table: 'green',
  timer: false,
  animations: null,
}

export function settingsReducer(s: Settings, action: SettingsAction): Settings {
  switch (action.type) {
    case 'toggle':
      return { ...s, [action.key]: !s[action.key] }
    case 'animations':
      return s.animations === action.value ? s : { ...s, animations: action.value }
    case 'language':
      return s.language === action.value ? s : { ...s, language: action.value }
    case 'table':
      return s.table === action.value ? s : { ...s, table: action.value }
  }
}

const isLanguageValue = (v: unknown): v is Language => typeof v === 'string' && isLanguage(v)
const isTableColour = (v: unknown): v is TableColour => TABLE_COLOURS.some((c) => c === v)
const pick = <T, F extends T | null>(v: unknown, ok: (v: unknown) => v is T, fallback: F): T | F => (ok(v) ? v : fallback)

/** Saved settings, or null when they aren't an object; a bad or missing field falls back to its default. */
export function parseSettings(v: unknown): Settings | null {
  if (!isRecord(v)) return null
  const d = DEFAULT_SETTINGS
  return {
    language: pick(field(v, 'language'), isLanguageValue, d.language),
    sound: pick(field(v, 'sound'), isBoolean, d.sound),
    highlightFree: pick(field(v, 'highlightFree'), isBoolean, d.highlightFree),
    bigNumbers: pick(field(v, 'bigNumbers'), isBoolean, d.bigNumbers),
    table: pick(field(v, 'table'), isTableColour, d.table),
    timer: pick(field(v, 'timer'), isBoolean, d.timer),
    animations: pick(field(v, 'animations'), isBoolean, d.animations),
  }
}
