import type { Tile } from '../core/game.ts'
import { isFree } from '../core/rules.ts'

export interface BoardInput {
  readonly tiles: readonly Tile[]
  readonly selected: number | null
  readonly hint: readonly number[]
}

export interface TileView {
  readonly tile: Tile
  readonly free: boolean
  readonly selected: boolean
  readonly hint: boolean
  /** Matched and still playing its shrink-and-fade. */
  readonly going: boolean
  /** Matched and flying into a family card: a copy flies, so the tile itself is hidden at once. */
  readonly flown: boolean
}

/**
 * The tiles to draw, bottom layer first and then top to bottom, left to right (so later
 * tiles paint over earlier ones). `leaving` are just-matched ids still animating out; `flown` those
 * of them flying into a family card.
 */
export function boardView(game: BoardInput, leaving: readonly number[], flown: readonly number[] = []): TileView[] {
  const live = game.tiles.filter((t) => !t.gone)
  return game.tiles
    .filter((t) => !t.gone || leaving.includes(t.id))
    .sort((a, b) => a.layer - b.layer || a.y - b.y || a.x - b.x)
    .map((tile) => ({
      tile,
      free: !tile.gone && isFree(tile, live),
      selected: game.selected === tile.id,
      hint: game.hint.includes(tile.id),
      going: tile.gone,
      flown: tile.gone && flown.includes(tile.id),
    }))
}
