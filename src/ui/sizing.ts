import type { Position } from '../core/layouts.ts'

/** Upper layers shift up-left by this share of the tile width. */
const LAYER_SHIFT = 0.1
/** The jade side, as a share of the tile width. */
const SIDE = 0.07
/** Gap around each tile, as a share of the tile width. */
const GAP = 0.025
/** Space kept free around the board, in px. */
const PAD = 12
export const MAX_TILE = 120
const MIN_TILE = 10
const MIN_SIDE = 2

export interface Area {
  readonly width: number
  readonly height: number
}

export interface BoardGeometry {
  /** Tile width and height (3:4), before the gap. */
  readonly tw: number
  readonly th: number
  /** Layer shift, side shadow and gap, in px. */
  readonly shift: number
  readonly side: number
  readonly gap: number
  /** Board box, placed in the centre of the area. */
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
  readonly minX: number
  readonly minY: number
  readonly maxLayer: number
}

export interface TileRect {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

/** The largest 3:4 tile (capped at 120 px) at which every position fits in the area, centred. */
export function fitBoard(positions: readonly Position[], area: Area): BoardGeometry {
  const xs = positions.map((p) => p.x)
  const ys = positions.map((p) => p.y)
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  const cols = (Math.max(...xs) + 2 - minX) / 2
  const rows = (Math.max(...ys) + 2 - minY) / 2
  const maxLayer = Math.max(...positions.map((p) => p.layer))
  const across = cols + LAYER_SHIFT * maxLayer
  const down = (rows * 4) / 3 + LAYER_SHIFT * maxLayer
  const w = area.width - PAD * 2
  const h = area.height - PAD * 2
  // The side is 7% of the tile but at least 2 px: the second pair of bounds covers small tiles.
  const fit = Math.min(w / (across + SIDE), h / (down + SIDE), (w - MIN_SIDE) / across, (h - MIN_SIDE) / down)
  const tw = Math.max(MIN_TILE, Math.min(MAX_TILE, fit))
  const th = (tw * 4) / 3
  const shift = tw * LAYER_SHIFT
  const side = Math.max(MIN_SIDE, tw * SIDE)
  const width = cols * tw + maxLayer * shift + side
  const height = rows * th + maxLayer * shift + side
  return {
    tw, th, shift, side, gap: Math.max(1, tw * GAP),
    left: (area.width - width) / 2, top: (area.height - height) / 2, width, height,
    minX, minY, maxLayer,
  }
}

/** Where a tile sits inside the board box: half-tile grid, shifted up-left per layer, inset by the gap. */
export function tileRect(g: BoardGeometry, p: Position): TileRect {
  const lift = (g.maxLayer - p.layer) * g.shift
  return {
    left: ((p.x - g.minX) * g.tw) / 2 + lift + g.gap,
    top: ((p.y - g.minY) * g.th) / 2 + lift + g.gap,
    width: g.tw - g.gap * 2,
    height: g.th - g.gap * 2,
  }
}
