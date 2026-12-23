import { LAYOUTS } from '../src/core/layouts.ts'
import { randomInt } from '../src/core/rng.ts'
import { matchGroup } from '../src/core/tiles.ts'

/** A stack board for quick random games: per spot its height, its neighbours and the tiles from the bottom up. */
export function stackBoard(layout) {
  const positions = LAYOUTS[layout]
  const spots = positions.flatMap((p) => (p.layer === 0 ? [{ x: p.x, y: p.y }] : []))
  const at = (x, y) => spots.findIndex((s) => s.x === x && s.y === y)
  return spots.map(({ x, y }) => ({
    left: at(x - 2, y),
    right: at(x + 2, y),
    ids: positions.flatMap((p, id) => (p.x === x && p.y === y ? [id] : [])),
  }))
}

/** The free tiles' spots: the top of each stack with an open left or right side at its height. */
export const freeSpots = (board, tops) =>
  board.flatMap((spot, i) => {
    const higher = (n) => n >= 0 && tops[n] >= tops[i]
    return tops[i] > 0 && !(higher(spot.left) && higher(spot.right)) ? [i] : []
  })

/** Plays random matching pairs (no undo, shuffle or hint) until none is left; true when it gets stuck. */
export function getsStuck(board, groups, rng) {
  const tops = board.map((s) => s.ids.length)
  for (let left = groups.length; left > 0; left -= 2) {
    const free = freeSpots(board, tops).map((i) => [i, groups[board[i].ids[tops[i] - 1]]])
    const pairs = free.flatMap(([a, ga], n) => free.slice(n + 1).flatMap(([b, gb]) => (ga === gb ? [[a, b]] : [])))
    if (pairs.length === 0) return true
    for (const spot of pairs[randomInt(rng, pairs.length)]) tops[spot]--
  }
  return false
}

/** The share (0 to 100) of `games` random games on this deal that get stuck. */
export function stuckShare(layout, faces, games, rng) {
  const board = stackBoard(layout)
  const groups = faces.map(matchGroup)
  let stuck = 0
  for (let i = 0; i < games; i++) if (getsStuck(board, groups, rng)) stuck++
  return (100 * stuck) / games
}
