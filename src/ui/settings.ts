export type TableColour = 'green' | 'blue' | 'light'

/** Player settings; phase 4 makes them editable and saves them. */
export interface Settings {
  readonly sound: boolean
  readonly highlightFree: boolean
  readonly bigNumbers: boolean
  readonly table: TableColour
}

export const DEFAULT_SETTINGS: Settings = { sound: true, highlightFree: true, bigNumbers: false, table: 'green' }
