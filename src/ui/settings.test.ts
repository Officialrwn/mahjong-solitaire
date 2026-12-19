import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, settingsReducer } from './settings.ts'

describe('settings', () => {
  it('starts with the timer off, free tiles highlighted, sound on, green table, English', () => {
    expect(DEFAULT_SETTINGS).toEqual({
      language: 'en', sound: true, highlightFree: true, bigNumbers: false, table: 'green', timer: false,
    })
  })

  it('toggles a switch and leaves the others', () => {
    const s = settingsReducer(DEFAULT_SETTINGS, { type: 'toggle', key: 'timer' })
    expect(s).toEqual({ ...DEFAULT_SETTINGS, timer: true })
    expect(settingsReducer(s, { type: 'toggle', key: 'timer' })).toEqual(DEFAULT_SETTINGS)
  })

  it('sets the language and table colour, keeping the same object when nothing changes', () => {
    expect(settingsReducer(DEFAULT_SETTINGS, { type: 'language', value: 'vi' }).language).toBe('vi')
    expect(settingsReducer(DEFAULT_SETTINGS, { type: 'table', value: 'light' }).table).toBe('light')
    expect(settingsReducer(DEFAULT_SETTINGS, { type: 'table', value: 'green' })).toBe(DEFAULT_SETTINGS)
  })
})
