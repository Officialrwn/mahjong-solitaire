import type { MouseEvent } from 'react'

interface Props {
  readonly label: string
  readonly disabled?: boolean
  readonly onPress: (e: MouseEvent<HTMLButtonElement>) => void
}

export function ToolButton({ label, disabled = false, onPress }: Props) {
  return (
    <button type="button" className="tbtn" disabled={disabled} onClick={onPress}>
      {label}
    </button>
  )
}
