import { matchGroup, type Face } from './tiles.ts'
import type { Position } from './layouts.ts'

/**
 * Free: no tile on the layer above overlaps it, and its left or right neighbour on the
 * same layer is missing. `others` may include the tile itself.
 */
export function isFree(tile: Position, others: readonly Position[]): boolean {
  let left = false
  let right = false
  for (const b of others) {
    if (b === tile) continue
    const dy = Math.abs(b.y - tile.y)
    if (b.layer === tile.layer + 1 && Math.abs(b.x - tile.x) < 2 && dy < 2) return false
    if (b.layer === tile.layer && dy < 2) {
      if (b.x === tile.x - 2) left = true
      else if (b.x === tile.x + 2) right = true
    }
  }
  return !(left && right)
}

export interface BoardTile extends Position {
  readonly id: number
  readonly face: Face
}

/** Ids of free tiles, grouped by match group (in board order). */
export function freeGroups(tiles: readonly BoardTile[]): number[][] {
  const groups = new Map<string, number[]>()
  for (const t of tiles) {
    if (!isFree(t, tiles)) continue
    const key = matchGroup(t.face)
    const ids = groups.get(key)
    if (ids) ids.push(t.id)
    else groups.set(key, [t.id])
  }
  return [...groups.values()]
}

/** The first free matching pair, or null when there is none. */
export function firstFreePair(tiles: readonly BoardTile[]): readonly [number, number] | null {
  for (const [a, b] of freeGroups(tiles)) if (a !== undefined && b !== undefined) return [a, b]
  return null
}

/** Number of pairs that can be played right now (as the mockup's status line counts them). */
export const pairCount = (tiles: readonly BoardTile[]): number =>
  freeGroups(tiles).reduce((sum, ids) => sum + Math.floor(ids.length / 2), 0)
