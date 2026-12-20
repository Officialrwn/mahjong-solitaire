import { useEffect, useRef, type MouseEvent } from 'react'

/**
 * Remembers the button that opened the first sheet of a chain (Menu → Settings, say) and focuses it
 * once every sheet has closed, after the tool bar and board are no longer inert.
 */
export function useOpener(open: boolean): (e: MouseEvent<HTMLElement>) => void {
  const opener = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (open || !opener.current) return
    if (opener.current.isConnected) opener.current.focus()
    opener.current = null
  }, [open])
  return (e) => {
    opener.current = e.currentTarget
  }
}
