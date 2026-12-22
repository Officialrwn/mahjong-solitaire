import { expect, test, type Page } from '@playwright/test'
import { LAYOUTS } from '../src/core/layouts.ts'
import { STRINGS, tileById } from './helpers.ts'

const HARD = '/?layout=hard2&seed=7'
/** The ids of each stack on Hard, bottom tile first (a tile's id is its place in the layout). */
const STACKS = Map.groupBy(LAYOUTS.hard2.map((p, id) => ({ ...p, id })), (p) => `${p.x},${p.y}`)
const stackOf = (id: number) => [...STACKS.values()].find((stack) => stack.some((t) => t.id === id)) ?? []
const topOf = (id: number) => stackOf(id).at(-1)?.id ?? -1

interface Drawn {
  readonly id: number
  readonly left: number
  readonly top: number
  readonly right: number
  readonly bottom: number
}

/** Every tile's face as drawn, the ones painted first first, and how far the jade side sticks out. */
const drawn = (page: Page): Promise<{ tiles: Drawn[]; side: number }> =>
  page.getByTestId('board').evaluate((board) => ({
    side: parseFloat(getComputedStyle(board).getPropertyValue('--s')),
    tiles: [...board.querySelectorAll('.tile')].map((el) => {
      const { left, top, right, bottom } = el.getBoundingClientRect()
      return { id: Number(el.getAttribute('data-id')), left, top, right, bottom }
    }),
  }))

const holds = (t: Drawn, x: number, y: number) => x > t.left && x < t.right && y > t.top && y < t.bottom
/** The tile seen at a point, by its face or its jade side: worked out from the picture, not from the page's hit test. */
const seenAt = (tiles: readonly Drawn[], side: number, x: number, y: number) =>
  tiles.findLast((t) => holds(t, x, y) || holds(t, x - side, y - side))?.id ?? -1
/** The top tile of the stack seen at a point, or null less than 1 px from another stack: browsers round there. */
const stackSeenAt = (tiles: readonly Drawn[], side: number, x: number, y: number) => {
  const near = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]].map(([dx = 0, dy = 0]) => topOf(seenAt(tiles, side, x + dx, y + dy)))
  return new Set(near).size === 1 ? (near[0] ?? null) : null
}

/** Taps a point and checks that `id` answers: selected (a second tap lets go) when free, else a shake. */
async function tapAnswers(page: Page, id: number, x: number, y: number, what: string) {
  const tile = tileById(page, id)
  await page.touchscreen.tap(x, y)
  if ((await tile.getAttribute('data-free')) === 'true') {
    await expect(tile, what).toHaveClass(/\bsel\b/)
    await page.touchscreen.tap(x, y)
    await expect(page.locator('.tile.sel'), what).toHaveCount(0)
  } else {
    await expect(tile, what).toHaveClass(/shake-/)
    await expect(page.getByTestId('toast')).toHaveText(STRINGS.en.blocked)
    await expect(page.locator('.tile.sel'), what).toHaveCount(0)
  }
}

test.beforeEach(async ({ page }) => {
  await page.goto(HARD)
  await expect(page.locator('.tile')).toHaveCount(144)
})

test('taps on the side of every stack count for its top tile', async ({ page }) => {
  test.slow()
  const { tiles, side } = await drawn(page)
  let ownSides = 0
  for (const stack of STACKS.values()) {
    const bottom = tiles.find((t) => t.id === stack[0]?.id)
    const top = tiles.find((t) => t.id === stack.at(-1)?.id)
    if (!bottom || !top) throw new Error('no such stack')
    const midX = (top.left + top.right) / 2
    const midY = (top.top + top.bottom) / 2
    const points = [
      ['right, just past the face', top.right + 2, midY],
      ['right, the outer end', bottom.right + side - 1, midY + (bottom.top - top.top)],
      ['below, just past the face', midX, top.bottom + 2],
      ['below, the outer end', midX + (bottom.left - top.left), bottom.bottom + side - 1],
    ] as const
    for (const [where, x, y] of points) {
      if (stackSeenAt(tiles, side, x, y) !== top.id) continue
      ownSides++
      await tapAnswers(page, top.id, x, y, `stack ${stack[0]?.x},${stack[0]?.y} ${where}`)
    }
  }
  // Next to a stack of the same height a side is too narrow to test: these are the high stacks' wide sides.
  expect(ownSides).toBeGreaterThan(30)
})

test('every half pixel from the face to the end of the side counts for the top tile', async ({ page }) => {
  test.slow()
  const { tiles, side } = await drawn(page)
  // The last stack of the board: nothing right of it or below it.
  const stack = [...STACKS.values()].at(-1) ?? []
  const bottom = tiles.find((t) => t.id === stack[0]?.id)
  const top = tiles.find((t) => t.id === stack.at(-1)?.id)
  if (!bottom || !top) throw new Error('no such stack')
  for (let d = -1; top.right + d < bottom.right + side - 1; d += 0.5) {
    await tapAnswers(page, top.id, top.right + d, (top.top + top.bottom) / 2, `${d} px right of the face`)
    await tapAnswers(page, top.id, (top.left + top.right) / 2, top.bottom + d, `${d} px below the face`)
  }
})

test('taps on a face pick the tile you see, also at its corners', async ({ page }) => {
  test.slow()
  const { tiles, side } = await drawn(page)
  for (const [i, stack] of [...STACKS.values()].entries()) {
    const top = tiles.find((t) => t.id === stack.at(-1)?.id)
    if (!top) throw new Error('no such stack')
    const corners = [[top.left + 7, top.top + 7], [top.right - 7, top.top + 7], [top.left + 7, top.bottom - 7], [top.right - 7, top.bottom - 7]] as const
    for (const [x, y] of [[(top.left + top.right) / 2, (top.top + top.bottom) / 2], corners[i % 4] ?? corners[0]] as const) {
      const seen = stackSeenAt(tiles, side, x, y)
      if (seen === null) continue
      await tapAnswers(page, seen, x, y, `tile ${top.id} at ${x},${y}`)
    }
  }
})

test('a selected or hinted top tile answers to its side, and a stack that got lower to its new top', async ({ page }) => {
  const ids = [...STACKS.values()].flatMap((stack) => stack.at(-1)?.id ?? [])
  await page.getByRole('button', { name: STRINGS.en.hint, exact: true }).tap()
  const ringed = await page.locator('.tile.hint').evaluateAll((els) => els.map((el) => Number(el.getAttribute('data-id'))))
  expect(ringed.every((id) => ids.includes(id))).toBe(true)
  const { tiles, side } = await drawn(page)
  /** A point on the side of the stack under tile `id`, right of its face or below it. */
  const sideOf = (id: number): readonly [number, number] => {
    const t = tiles.find((d) => d.id === id)
    if (!t) throw new Error(`no tile ${id}`)
    const points = [2, 3, 4, 5].flatMap((d) => [[t.right + d, (t.top + t.bottom) / 2], [(t.left + t.right) / 2, t.bottom + d]] as const)
    const point = points.find(([x, y]) => stackSeenAt(tiles, side, x, y) === id)
    if (!point) throw new Error(`no side of tile ${id} in sight`)
    return point
  }
  const [a = -1, b = -1] = ringed
  await page.touchscreen.tap(...sideOf(a))
  await expect(tileById(page, a)).toHaveClass(/\bsel\b/)
  await page.touchscreen.tap(...sideOf(b))
  await expect(page.getByTestId('tile-card-layer')).toHaveCount(1)
  await expect(page.getByTestId('tile-card-layer')).toHaveCount(0, { timeout: 5000 })
  await expect(page.locator('.tile')).toHaveCount(142)
  // The same spot now shows the tile that was under it, or that tile's side.
  const under = stackOf(a).at(-2)?.id ?? -1
  await tapAnswers(page, under, ...sideOf(a), `tile ${under} under ${a}`)
})

test('the keyboard and a screen reader still act on the tile itself', async ({ page }) => {
  // The bottom tile of the first stack, whose top tile is free (the corner of the board).
  const [stack = []] = STACKS.values()
  await expect(tileById(page, stack.at(-1)?.id ?? -1)).toHaveAttribute('data-free', 'true')
  const low = stack[0]?.id ?? -1
  const tile = tileById(page, low)
  const blocked = async () => {
    await expect(tile).toHaveClass(/shake-/)
    await expect(page.locator('.tile.sel')).toHaveCount(0)
    await page.reload()
    await expect(page.locator('.tile')).toHaveCount(144)
  }
  await tile.press('Enter')
  await blocked()
  await tile.press('Space')
  await blocked()
  await tile.evaluate((el: HTMLElement) => el.click())
  await blocked()
  // A screen reader can also send a click in the middle of the tile, which the tiles on top cover.
  await tile.evaluate((el) => {
    const r = el.getBoundingClientRect()
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 }))
  })
  await blocked()
})
