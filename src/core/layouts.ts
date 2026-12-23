/** A tile position in half-tile units: a tile spans x..x+2 and y..y+2. */
export interface Position {
  readonly x: number
  readonly y: number
  readonly layer: number
}

export type LayoutId = 'easy2' | 'medium2' | 'hard2' | 'bridge' | 'block' | 'ring' | 'valley'

/** Tiles in stacks: each digit is the height of the stack on that spot. Bottom layer first, then row by row. */
function stacks(rows: readonly string[]): Position[] {
  const spots = rows.flatMap((row, y) => [...row].map((height, x) => ({ x: x * 2, y: y * 2, height: Number(height) })))
  const layers = Math.max(...spots.map((s) => s.height))
  return Array.from({ length: layers }, (_, layer) => spots.filter((s) => s.height > layer).map(({ x, y }) => ({ x, y, layer }))).flat()
}

/** A saved game is read against its layout, so a layout that changes needs a new id (and its old one in RETIRED). */
export const LAYOUTS: Readonly<Record<LayoutId, readonly Position[]>> = {
  easy2: stacks(['1221', '1331', '1331', '1331', '1221']),
  medium2: stacks(['12321', '23332', '23432', '23432', '23332', '12321']),
  hard2: stacks(['234432', '234432', '345543', '345543', '345543', '234432', '234432']),
  bridge: stacks(['345543', '234432', '234432', '345543', '234432', '234432', '345543']),
  block: stacks(['343343', '343343', '343343', '444444', '343343', '343343', '343343']),
  ring: stacks(['444444', '433334', '433334', '422224', '433334', '433334', '444444']),
  valley: stacks(['543345', '543345', '422224', '422224', '422224', '543345', '543345']),
}

/** Ids of earlier boards, each with today's layout of the same difficulty. */
const RETIRED: ReadonlyMap<unknown, LayoutId> = new Map([['easy', 'easy2'], ['medium', 'medium2'], ['turtle', 'hard2']])

export const isLayoutId = (v: unknown): v is LayoutId => typeof v === 'string' && Object.hasOwn(LAYOUTS, v)

/** Today's layout for the id of an earlier board, or null for any other value. */
export const successorOf = (v: unknown): LayoutId | null => RETIRED.get(v) ?? null
