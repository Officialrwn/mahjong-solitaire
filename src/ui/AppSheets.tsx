import type { LayoutId } from '../core/layouts.ts'
import { FamilySheet } from './FamilySheet.tsx'
import type { PersonView } from './familyView.ts'
import type { Settings, SettingsAction } from './settings.ts'
import { SettingsSheet } from './SettingsSheet.tsx'
import { MenuSheet, NewGameSheet } from './sheets.tsx'

export type SheetId = 'menu' | 'newGame' | 'settings' | 'family'

interface Props {
  readonly sheet: SheetId | null
  readonly onSheet: (sheet: SheetId | null) => void
  readonly layout: LayoutId
  /** Tiles are still on the board, so a new game ends one. */
  readonly inProgress: boolean
  readonly settings: Settings
  /** Animations play now: the player's choice, or the device's. */
  readonly animations: boolean
  readonly onSettings: (action: SettingsAction) => void
  /** The family feature is on: Settings shows the Family row. */
  readonly familyOn: boolean
  /** The family for Settings → Your family, or null when there is none. */
  readonly people: readonly PersonView[] | null
  readonly onNewGame: (layout: LayoutId) => void
  readonly onRestart: () => void
}

/** The sheets opened from Menu: Menu, New game, Settings and Settings → Your family. */
export function AppSheets({ sheet, onSheet, layout, inProgress, settings, animations, onSettings, familyOn, people, onNewGame, onRestart }: Props) {
  const close = () => onSheet(null)
  switch (sheet) {
    case 'menu':
      return <MenuSheet onNewGame={() => onSheet('newGame')} onRestart={onRestart} onSettings={() => onSheet('settings')} onClose={close} />
    case 'newGame':
      return <NewGameSheet current={layout} inProgress={inProgress} onStart={onNewGame} onClose={close} />
    case 'settings':
      return <SettingsSheet settings={settings} animations={animations} onChange={onSettings} onFamily={familyOn ? () => onSheet('family') : null} onClose={close} />
    case 'family':
      return <FamilySheet people={people} onBack={() => onSheet('settings')} onClose={close} />
    case null:
      return null
  }
}
