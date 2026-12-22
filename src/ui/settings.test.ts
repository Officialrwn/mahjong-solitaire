import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, parseSettings, settingsReducer } from './settings.ts'

describe('settings', () => {
  it('starts with the timer off, free tiles highlighted, sound on, green table, English', () => {
    expect(DEFAULT_SETTINGS).toEqual({
      language: 'en', sound: true, highlightFree: true, bigNumbers: false, table: 'green', timer: false, animations: null,
    })
  })

  it('toggles a switch and leaves the others', () => {
    const s = settingsReducer(DEFAULT_SETTINGS, { type: 'toggle', key: 'timer' })
    expect(s).toEqual({ ...DEFAULT_SETTINGS, timer: true })
    expect(settingsReducer(s, { type: 'toggle', key: 'timer' })).toEqual(DEFAULT_SETTINGS)
  })

  it('keeps the player\'s choice of animations, and follows the device until there is one', () => {
    const on = settingsReducer(DEFAULT_SETTINGS, { type: 'animations', value: true })
    expect(on).toEqual({ ...DEFAULT_SETTINGS, animations: true })
    expect(settingsReducer(on, { type: 'animations', value: true })).toBe(on)
    expect(parseSettings({ timer: true })?.animations).toBeNull()
  })

  it('sets the language and table colour, keeping the same object when nothing changes', () => {
    expect(settingsReducer(DEFAULT_SETTINGS, { type: 'language', value: 'vi' }).language).toBe('vi')
    expect(settingsReducer(DEFAULT_SETTINGS, { type: 'table', value: 'light' }).table).toBe('light')
    expect(settingsReducer(DEFAULT_SETTINGS, { type: 'table', value: 'green' })).toBe(DEFAULT_SETTINGS)
  })

  it('parses saved settings, keeping good fields and defaulting bad ones', () => {
    const mine = { language: 'vi', sound: false, highlightFree: false, bigNumbers: true, table: 'light', timer: true, animations: false }
    expect(parseSettings(mine)).toEqual(mine)
    expect(parseSettings({})).toEqual(DEFAULT_SETTINGS)
    expect(parseSettings({ language: 'fr', sound: 'off', table: 'red', timer: 1, animations: 'on', bigNumbers: true })).toEqual({ ...DEFAULT_SETTINGS, bigNumbers: true })
    expect(parseSettings(JSON.parse('{"__proto__":{"timer":true},"table":"toString"}'))).toEqual(DEFAULT_SETTINGS)
    for (const v of [null, 'vi', [], 3]) expect(parseSettings(v)).toBeNull()
  })
})
