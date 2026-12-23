// Picks the deals of the levels: `node scripts/pick-levels.mjs` writes src/core/levelTable.ts (board and seed per
// level) and src/core/levelPins.json (what the tests check). The same code always gives the same files.
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { gameKey } from '../src/core/cards.ts'
import { dealLayout } from '../src/core/game.ts'
import { seededRng } from '../src/core/rng.ts'
import { stuckShare } from './playouts.mjs'

const BOARDS = ['hard2', 'bridge', 'block', 'ring', 'valley']
// The share of careless games that get stuck, per chapter: its first and ninth level, its fifth and its tenth.
const FROM = [40, 50, 58, 65, 70]
const TO = [62, 70, 77, 82, 87]
const FIFTH = [66, 75, 82, 87, 91]
const TENTH = [75, 84, 89, 93, 95]
const LEVELS = 100

const QUICK = 60
const FINAL = 1000
/** How far the quick and the final share may be from the target, in points. */
const QUICK_OFF = 8
const FINAL_OFF = 1.5
const MAX_SEEDS = 9000

/** Levels 51 and on have the last chapter's two hardest settings. */
export function target(level) {
  const chapter = Math.floor((level - 1) / 10)
  const step = (level - 1) % 10
  if (chapter >= BOARDS.length) return step % 5 === 4 ? TENTH.at(-1) : FIFTH.at(-1)
  if (step === 4) return FIFTH[chapter]
  if (step === 9) return TENTH[chapter]
  return Math.round(FROM[chapter] + ((TO[chapter] - FROM[chapter]) * step) / 8)
}

/** The first seed of this level's own range whose deal is close enough to the target. */
export function pickLevel(level) {
  const board = BOARDS[Math.floor((level - 1) / 10) % BOARDS.length]
  const want = target(level)
  for (let seed = level * 10_000; seed < level * 10_000 + MAX_SEEDS; seed++) {
    const { faces } = dealLayout(board, seededRng(seed))
    if (Math.abs(stuckShare(board, faces, QUICK, seededRng(seed + 1_000_000_000)) - want) > QUICK_OFF) continue
    const stuck = stuckShare(board, faces, FINAL, seededRng(seed + 2_000_000_000))
    if (Math.abs(stuck - want) <= FINAL_OFF) return { level, board, seed, target: want, stuck, key: gameKey(board, faces) }
  }
  throw new Error(`No deal found for level ${level}`)
}

const table = (rows) => `import type { LayoutId } from './layouts.ts'

/** The deal of each level: board and seed. Written by scripts/pick-levels.mjs; don't edit it by hand. */
export const LEVEL_TABLE: readonly (readonly [LayoutId, number])[] = [
${rows.map((r) => `  ['${r.board}', ${r.seed}],`).join('\n')}
]
`

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const rows = []
  for (let level = 1; level <= LEVELS; level++) {
    const row = pickLevel(level)
    rows.push(row)
    console.log(`${level} ${row.board} seed ${row.seed} target ${row.target} stuck ${row.stuck}`)
  }
  const out = (name) => new URL(`../src/core/${name}`, import.meta.url)
  writeFileSync(out('levelTable.ts'), table(rows))
  writeFileSync(out('levelPins.json'), `[\n${rows.map(({ level, target: want, stuck, key }) => `  ${JSON.stringify({ level, target: want, stuck, key })}`).join(',\n')}\n]\n`)
}
