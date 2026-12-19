import { useEffect, useState } from 'react'

export const TOAST_MS = 2800

/** A short message at the top of the board. Remount it (new key) to show a new one. */
export function Toast({ message }: { message: string }) {
  const [shown, setShown] = useState(true)
  useEffect(() => {
    const timer = setTimeout(() => setShown(false), TOAST_MS)
    return () => clearTimeout(timer)
  }, [])
  return shown ? (
    <div className="toast" role="status" data-testid="toast">
      {message}
    </div>
  ) : null
}
