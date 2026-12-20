import type { MouseEvent } from 'react'
import { Icon, type IconName } from './icons.tsx'

interface Props {
  readonly label: string
  readonly icon?: IconName
  readonly kind?: 'primary' | 'quiet'
  readonly disabled?: boolean
  readonly onPress: (e: MouseEvent<HTMLButtonElement>) => void
}

/** A full-width 62 px sheet button; one primary per sheet, quiet for Close-like actions. */
export function SheetButton({ label, icon, kind, disabled = false, onPress }: Props) {
  return (
    <button type="button" className={kind ? `btn ${kind}` : 'btn'} disabled={disabled} onClick={onPress}>
      {icon && <Icon name={icon} />}
      {label}
    </button>
  )
}
