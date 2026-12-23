import { useT } from '../i18n/index.ts'
import { Sheet } from './Sheet.tsx'
import { SheetButton } from './SheetButton.tsx'
import type { StuckSheet } from './stuck.ts'

interface MenuProps {
  /** Only over the board: to the map, and the same deal from the start. */
  readonly game: { readonly onMap: () => void; readonly onRestart: () => void } | null
  readonly onSettings: () => void
  readonly onClose: () => void
}

export function MenuSheet({ game, onSettings, onClose }: MenuProps) {
  const t = useT()
  return (
    <Sheet title={t('menu')} testId="sheet-menu" onClose={onClose}>
      {game && <SheetButton icon="map" label={t('map')} onPress={game.onMap} />}
      {game && <SheetButton icon="restart" label={t('restart')} onPress={game.onRestart} />}
      <SheetButton icon="gear" label={t('settings')} onPress={onSettings} />
      <p className="note saved">{t('saved')}</p>
      <SheetButton kind="quiet" label={t('close')} onPress={onClose} />
    </Sheet>
  )
}

interface StartProps {
  readonly level: number
  readonly onStart: () => void
  readonly onClose: () => void
}

/** Asks before another level ends the game in progress. */
export function StartSheet({ level, onStart, onClose }: StartProps) {
  const t = useT()
  return (
    <Sheet title={t('level', { n: level })} testId="sheet-start" onClose={onClose}>
      <p>{t('endNote')}</p>
      <SheetButton kind="primary" label={t('start')} onPress={onStart} />
      <SheetButton kind="quiet" label={t('close')} onPress={onClose} />
    </Sheet>
  )
}

interface StuckProps {
  readonly kind: StuckSheet
  readonly canUndo: boolean
  readonly onShuffle: () => void
  readonly onUndo: () => void
  readonly onRestart: () => void
  readonly onMap: () => void
}

/** No moves left: closes only through its buttons. */
export function StuckSheetView({ kind, canUndo, onShuffle, onUndo, onRestart, onMap }: StuckProps) {
  const t = useT()
  return (
    <Sheet title={t('stuck')} testId="sheet-stuck" onClose={null}>
      {kind === 'shuffle' ? (
        <>
          <p>{t('stuckBody')}</p>
          <SheetButton kind="primary" icon="shuffle" label={t('shuffle')} onPress={onShuffle} />
          <SheetButton icon="undo" label={t('undoLast')} disabled={!canUndo} onPress={onUndo} />
        </>
      ) : (
        <>
          <p>{t('noShuffleBody')}</p>
          <SheetButton kind="primary" icon="undo" label={t('undoLast')} disabled={!canUndo} onPress={onUndo} />
          <SheetButton icon="restart" label={t('restart')} onPress={onRestart} />
        </>
      )}
      <SheetButton kind="quiet" label={t('map')} onPress={onMap} />
    </Sheet>
  )
}
