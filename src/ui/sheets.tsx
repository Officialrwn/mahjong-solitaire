import { useState } from 'react'
import type { LayoutId } from '../core/layouts.ts'
import { useT } from '../i18n/index.ts'
import { LayoutOption } from './LayoutOption.tsx'
import { LAYOUT_ORDER } from './layoutText.ts'
import { Sheet } from './Sheet.tsx'
import { SheetButton } from './SheetButton.tsx'
import type { StuckSheet } from './stuck.ts'

interface MenuProps {
  readonly onNewGame: () => void
  readonly onRestart: () => void
  readonly onSettings: () => void
  readonly onClose: () => void
}

export function MenuSheet({ onNewGame, onRestart, onSettings, onClose }: MenuProps) {
  const t = useT()
  return (
    <Sheet title={t('menu')} testId="sheet-menu" onClose={onClose}>
      <SheetButton icon="plus" label={t('newGame')} onPress={onNewGame} />
      <SheetButton icon="restart" label={t('restart')} onPress={onRestart} />
      <SheetButton icon="gear" label={t('settings')} onPress={onSettings} />
      <p className="note saved">{t('saved')}</p>
      <SheetButton kind="quiet" label={t('close')} onPress={onClose} />
    </Sheet>
  )
}

interface NewGameProps {
  readonly current: LayoutId
  /** Tiles are still on the board, so starting ends a game. */
  readonly inProgress: boolean
  readonly onStart: (layout: LayoutId) => void
  readonly onClose: () => void
}

export function NewGameSheet({ current, inProgress, onStart, onClose }: NewGameProps) {
  const t = useT()
  const [pick, setPick] = useState(current)
  return (
    <Sheet title={t('pick')} testId="sheet-newgame" onClose={onClose}>
      <div role="radiogroup" aria-label={t('pick')}>
        {LAYOUT_ORDER.map((id) => (
          <LayoutOption key={id} layout={id} chosen={pick === id} onPick={setPick} />
        ))}
      </div>
      {inProgress && <p className="note">{t('endNote')}</p>}
      <SheetButton kind="primary" label={t('start')} onPress={() => onStart(pick)} />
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
  readonly onNewGame: () => void
}

/** No moves left: closes only through its buttons. */
export function StuckSheetView({ kind, canUndo, onShuffle, onUndo, onRestart, onNewGame }: StuckProps) {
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
      <SheetButton kind="quiet" label={t('newGame')} onPress={onNewGame} />
    </Sheet>
  )
}
