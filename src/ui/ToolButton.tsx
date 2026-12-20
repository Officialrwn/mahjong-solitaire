import type { MouseEvent } from 'react'
import { Icon, type IconName } from './icons.tsx'

interface Props {
  readonly icon: IconName
  readonly label: string
  readonly disabled?: boolean
  readonly onPress: (e: MouseEvent<HTMLButtonElement>) => void
}

export function ToolButton({ icon, label, disabled = false, onPress }: Props) {
  return (
    <button type="button" className="tbtn" disabled={disabled} onClick={onPress}>
      <Icon name={icon} />
      <span>{label}</span>
    </button>
  )
}
