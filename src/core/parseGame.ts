import type { GameState, Tile, UndoEntry } from './game.ts'
import { field, isBoolean, isCount, isRecord, listOf } from './json.ts'
import { LAYOUTS, isLayoutId, type LayoutId, type Position } from './layouts.ts'
import { isLevel, levelDeal } from './levels.ts'
import { isFree } from './rules.ts'
import { ALL_FACES, facesMatch, matchGroup, type Face } from './tiles.ts'

/** More undo steps than any game keeps (a 144-tile game has 72 matches, with at most one shuffle before each and one at the end). */
export const MAX_HISTORY = 1000

const FACES: ReadonlySet<string> = new Set(ALL_FACES)
const isFace = (v: unknown): v is Face => typeof v === 'string' && FACES.has(v)

function parseFaces(v: unknown, count: number): Face[] | null {
  const items = listOf(v, count)
  if (!items || items.length !== count) return null
  const faces: Face[] = []
  for (const item of items) {
    if (!isFace(item)) return null
    faces.push(item)
  }
  return faces
}

/** Tiles in layout order: tile i has id i and sits on the layout's position i. */
function parseTiles(v: unknown, positions: readonly Position[]): Tile[] | null {
  const items = listOf(v, positions.length)
  if (!items || items.length !== positions.length) return null
  const tiles: Tile[] = []
  for (const [id, item] of items.entries()) {
    const p = positions[id]
    if (!p || !isRecord(item)) return null
    const face = field(item, 'face')
    const gone = field(item, 'gone')
    const placed = field(item, 'id') === id && field(item, 'x') === p.x && field(item, 'y') === p.y && field(item, 'layer') === p.layer
    if (!placed || !isFace(face) || !isBoolean(gone)) return null
    tiles.push({ id, x: p.x, y: p.y, layer: p.layer, face, gone })
  }
  return tiles
}

function parseEntry(v: unknown, count: number): UndoEntry | null {
  if (!isRecord(v)) return null
  const kind = field(v, 'kind')
  if (kind === 'shuffle') {
    const faces = parseFaces(field(v, 'faces'), count)
    return faces && { kind, faces }
  }
  const ids = listOf(field(v, 'ids'), 2)
  const [a, b] = ids ?? []
  if (kind !== 'match' || ids?.length !== 2 || !isCount(a) || !isCount(b) || a === b || a >= count || b >= count) return null
  return { kind, ids: [a, b] }
}

function parseHistory(v: unknown, count: number): UndoEntry[] | null {
  const items = listOf(v, MAX_HISTORY)
  if (!items) return null
  const history: UndoEntry[] = []
  for (const item of items) {
    const entry = parseEntry(item, count)
    if (!entry || (entry.kind === 'shuffle' && history.at(-1)?.kind === 'shuffle')) return null
    history.push(entry)
  }
  return history
}

/** Every match group has an even count, so the deal can be cleared. */
function pairsUp(faces: readonly Face[]): boolean {
  const counts = new Map<string, number>()
  for (const f of faces) counts.set(matchGroup(f), (counts.get(matchGroup(f)) ?? 0) + 1)
  return [...counts.values()].every((n) => n % 2 === 0)
}

const sameFaces = (a: readonly Face[], b: readonly Face[]): boolean => a.length === b.length && a.every((f, i) => f === b[i])

/** A shuffle re-deals only the tiles still on the board: gone tiles keep their faces, the live faces are the same set. */
function isReshuffle(before: readonly Face[], after: readonly Face[], gone: ReadonlySet<number>): boolean {
  const live = (faces: readonly Face[]) => faces.filter((_, i) => !gone.has(i)).sort()
  return before.every((f, i) => !gone.has(i) || after[i] === f) && live(before).length >= 2 && sameFaces(live(before), live(after))
}

function canMatch([a, b]: readonly [number, number], faces: readonly Face[], tiles: readonly Tile[], gone: ReadonlySet<number>): boolean {
  const live = tiles.filter((t) => !gone.has(t.id))
  const ta = tiles[a]
  const tb = tiles[b]
  const fa = faces[a]
  const fb = faces[b]
  if (!ta || !tb || !fa || !fb || gone.has(a) || gone.has(b)) return false
  return isFree(ta, live) && isFree(tb, live) && facesMatch(fa, fb)
}

/**
 * Plays the history forward from the deal: each match takes two free matching tiles, each shuffle
 * starts from the faces it recorded and re-deals the live tiles. The result must be the saved board,
 * so every undo step lands on a real position.
 */
function replays(initialFaces: readonly Face[], history: readonly UndoEntry[], tiles: readonly Tile[]): boolean {
  const final = tiles.map((t) => t.face)
  const before = history.flatMap((e) => (e.kind === 'shuffle' ? [e.faces] : []))
  const gone = new Set<number>()
  let faces = initialFaces
  let shuffles = 0
  for (const entry of history) {
    if (entry.kind === 'match') {
      if (!canMatch(entry.ids, faces, tiles, gone)) return false
      entry.ids.forEach((id) => gone.add(id))
      continue
    }
    shuffles++
    const next = before[shuffles] ?? final
    if (!sameFaces(entry.faces, faces) || !isReshuffle(faces, next, gone)) return false
    faces = next
  }
  return sameFaces(faces, final) && tiles.every((t) => t.gone === gone.has(t.id))
}

/** The level a saved game belongs to; null for none, or for one that isn't played on this board (the game goes on without stars). */
const parseLevel = (v: unknown, layout: LayoutId): number | null => (isLevel(v) && levelDeal(v).layout === layout ? v : null)

/** Shuffles used: games saved before the levels don't have the count. */
const parseShuffles = (v: unknown): number | null => (v === undefined ? 0 : isCount(v) ? v : null)

/**
 * A saved game, checked field by field against its layout and replayed, or null when anything is off.
 * The selection and a shown hint are not kept.
 */
export function parseGameState(v: unknown): GameState | null {
  if (!isRecord(v)) return null
  const layout = field(v, 'layout')
  if (!isLayoutId(layout)) return null
  const positions = LAYOUTS[layout]
  const tiles = parseTiles(field(v, 'tiles'), positions)
  const initialFaces = parseFaces(field(v, 'initialFaces'), positions.length)
  const history = parseHistory(field(v, 'history'), positions.length)
  const hintsUsed = field(v, 'hintsUsed')
  const undosUsed = field(v, 'undosUsed')
  const shufflesUsed = parseShuffles(field(v, 'shufflesUsed'))
  if (!tiles || !initialFaces || !history || !isCount(hintsUsed) || !isCount(undosUsed) || shufflesUsed === null) return null
  if (!pairsUp(initialFaces) || !replays(initialFaces, history, tiles)) return null
  const level = parseLevel(field(v, 'level'), layout)
  return { layout, tiles, initialFaces, selected: null, hint: [], history, hintsUsed, undosUsed, shufflesUsed, level }
}
