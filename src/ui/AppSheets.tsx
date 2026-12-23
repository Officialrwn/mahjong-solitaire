import type { ReactNode } from 'react'
import { FamilySheet } from './FamilySheet.tsx'
import type { PersonView } from './familyView.ts'
import type { Settings, SettingsAction } from './settings.ts'
import { SettingsSheet } from './SettingsSheet.tsx'
import { MenuSheet, StartSheet } from './sheets.tsx'

/** A sheet by name, `update` for the new-version notice, or the question before `start` (a level) ends the game in progress. */
export type SheetId = 'menu' | 'settings' | 'family' | 'update' | { readonly start: number }

interface Props {
  readonly sheet: SheetId | null
  readonly onSheet: (sheet: SheetId | null) => void
  readonly settings: Settings
  /** Animations play now: the player's choice, or the device's. */
  readonly animations: boolean
  readonly onSettings: (action: SettingsAction) => void
  /** The family feature is on: Settings shows the Family row. */
  readonly familyOn: boolean
  /** The family for Settings → Your family, or null when there is none. */
  readonly people: readonly PersonView[] | null
  /** What the Menu offers over the board; null on the map. */
  readonly game: { readonly onMap: () => void; readonly onRestart: () => void } | null
  readonly onStart: (level: number) => void
  /** The new-version sheet, while there is a notice. */
  readonly update: ReactNode
}

/** The sheets opened from Menu (Menu, Settings and Settings → Your family) and the question before a new level. */
export function AppSheets({ sheet, onSheet, settings, animations, onSettings, familyOn, people, game, onStart, update }: Props) {
  const close = () => onSheet(null)
  switch (sheet) {
    case 'menu':
      return <MenuSheet game={game} onSettings={() => onSheet('settings')} onClose={close} />
    case 'settings':
      return <SettingsSheet settings={settings} animations={animations} onChange={onSettings} onFamily={familyOn ? () => onSheet('family') : null} onClose={close} />
    case 'family':
      return <FamilySheet people={people} onBack={() => onSheet('settings')} onClose={close} />
    case 'update':
      return update
    case null:
      return null
    default:
      return <StartSheet level={sheet.start} onStart={() => onStart(sheet.start)} onClose={close} />
  }
}
