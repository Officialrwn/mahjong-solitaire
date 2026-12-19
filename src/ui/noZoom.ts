/** iOS Safari ignores user-scalable=no, so cancel its pinch gesture events (non-passive, or preventDefault is ignored). */
export function blockPinchZoom(target: EventTarget): void {
  const cancel = (e: Event) => e.preventDefault()
  for (const type of ['gesturestart', 'gesturechange']) target.addEventListener(type, cancel, { passive: false })
}
