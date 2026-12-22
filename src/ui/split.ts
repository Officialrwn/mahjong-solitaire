import type { Position } from '../core/layouts.ts'

/** Space between the two halves, in half-tile units. */
const HALVES_GAP = 1

/**
 * Where each tile is drawn on a sideways screen: the top rows stay on the left, the bottom rows go to the
 * right of them (with an odd number of rows the left half has one more, and the right half sits in the
 * middle of its height). Drawing only: rows stay whole, so the game itself never uses these positions.
 */
export function sideBySide(positions: readonly Position[]): (p: Position) => Position {
  const columns = Math.max(...positions.map((p) => p.x)) + 2
  const rows = (Math.max(...positions.map((p) => p.y)) + 2) / 2
  const leftRows = Math.ceil(rows / 2)
  const extraRows = leftRows * 2 - rows
  return (p) => (p.y < leftRows * 2 ? p : { x: p.x + columns + HALVES_GAP, y: p.y - leftRows * 2 + extraRows, layer: p.layer })
}
