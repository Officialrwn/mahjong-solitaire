/** The shield goes once no tap has come for this long. */
export const PAUSE_MS = 500
/** Taps this close to the first one, in px, are in the same spot. */
const SPOT_PX = 40

type Rect = Pick<DOMRectReadOnly, 'left' | 'top' | 'right' | 'bottom'>

/** The square around `spot`, within the one of `parts` that it is in; null when it is in none of them. */
export function shieldAt({ x, y }: { readonly x: number; readonly y: number }, parts: readonly Rect[]): Rect | null {
  const part = parts.find((p) => x >= p.left && x <= p.right && y >= p.top && y <= p.bottom)
  return part
    ? {
        left: Math.max(part.left, x - SPOT_PX),
        top: Math.max(part.top, y - SPOT_PX),
        right: Math.min(part.right, x + SPOT_PX),
        bottom: Math.min(part.bottom, y + SPOT_PX),
      }
    : null
}
