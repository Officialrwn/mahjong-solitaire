import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react'

const FOCUSABLE = 'button:not(:disabled), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
/** A card after a match: it can still have focus while it fades out, but is about to go. */
const CARD = '.fx'
/** Where focus goes when the opener is gone or can't take it (a matched tile): the Menu button. */
const FOCUS_HOME = '.tools .tbtn, .mapfoot .tbtn'

export const focusHome = () => document.querySelector<HTMLElement>(FOCUS_HOME)?.focus()

interface Props {
  readonly title: string
  readonly testId: string
  /** Called on Escape or a tap on the scrim; null for a sheet that closes only through its buttons. */
  readonly onClose: (() => void) | null
  readonly children: ReactNode
}

/** Moves focus into the sheet on open and back to the element that had it (else to Menu) on close. */
function useFocusReturn(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const active = document.activeElement
    const opener = active instanceof HTMLElement && active !== document.body && !active.closest(CARD) ? active : null
    const first = ref.current?.querySelector<HTMLElement>(FOCUSABLE)
    first?.focus()
    return () => {
      if (opener?.isConnected) opener.focus()
      if (document.activeElement === opener) return
      focusHome()
    }
  }, [ref])
}

/** A modal sheet: bottom sheet upright, centred dialog sideways (CSS), over a scrim. */
export function Sheet({ title, testId, onClose, children }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useFocusReturn(ref)
  useEffect(() => {
    if (!onClose) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="scrim" data-testid="scrim" onClick={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="sheet" ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} data-testid={testId}>
        <h2 id={titleId}>{title}</h2>
        {children}
      </div>
    </div>
  )
}
