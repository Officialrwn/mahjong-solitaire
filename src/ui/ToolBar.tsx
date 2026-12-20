import type { MouseEvent } from 'react'
import { ToolButton } from './ToolButton.tsx'
import { useT } from '../i18n/index.ts'

interface Props {
  /** Out of reach while a sheet is open. */
  readonly inert: boolean
  readonly canHint: boolean
  readonly canUndo: boolean
  readonly canShuffle: boolean
  readonly onMenu: (e: MouseEvent<HTMLButtonElement>) => void
  readonly onHint: () => void
  readonly onUndo: () => void
  readonly onShuffle: () => void
}

export function ToolBar(p: Props) {
  const t = useT()
  return (
    <nav className="tools" aria-label={t('controls')} inert={p.inert}>
      <ToolButton icon="menu" label={t('menu')} onPress={p.onMenu} />
      <ToolButton icon="hint" label={t('hint')} disabled={!p.canHint} onPress={p.onHint} />
      <ToolButton icon="undo" label={t('undo')} disabled={!p.canUndo} onPress={p.onUndo} />
      <ToolButton icon="shuffle" label={t('shuffle')} disabled={!p.canShuffle} onPress={p.onShuffle} />
    </nav>
  )
}
