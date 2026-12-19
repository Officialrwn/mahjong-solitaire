/** A tile position in half-tile units: a tile spans x..x+2 and y..y+2. */
export interface Position {
  readonly x: number
  readonly y: number
  readonly layer: number
}

export type LayoutId = 'easy' | 'medium' | 'turtle'

/** Tiles at whole-tile columns x0..x1 and rows y0..y1 of one layer. */
function grid(x0: number, x1: number, y0: number, y1: number, layer: number): Position[] {
  const out: Position[] = []
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push({ x: x * 2, y: y * 2, layer })
  return out
}

/** Turtle layer 0 rows: [first column, last column] per row. */
const TURTLE_ROWS: readonly (readonly [number, number])[] = [
  [1, 12], [3, 10], [2, 11], [1, 12], [1, 12], [2, 11], [3, 10], [1, 12],
]

export const LAYOUTS: Readonly<Record<LayoutId, readonly Position[]>> = {
  easy: [...grid(0, 3, 0, 5, 0), ...grid(1, 2, 1, 4, 1), ...grid(1, 2, 2, 3, 2)],
  medium: [...grid(0, 5, 0, 7, 0), ...grid(1, 4, 2, 5, 1), ...grid(1, 4, 3, 4, 2)],
  turtle: [
    ...TURTLE_ROWS.flatMap(([a, b], y) => grid(a, b, y, y, 0)),
    { x: 0, y: 7, layer: 0 },
    { x: 26, y: 7, layer: 0 },
    { x: 28, y: 7, layer: 0 },
    ...grid(4, 9, 1, 6, 1),
    ...grid(5, 8, 2, 5, 2),
    ...grid(6, 7, 3, 4, 3),
    { x: 13, y: 7, layer: 4 },
  ],
}
