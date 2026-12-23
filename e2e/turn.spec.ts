import { expect, test, type Page } from '@playwright/test'
import { STRINGS, hintPair, playHintedPair, sheet, sheetButton, skipTileCard, tileById, tilesLeft, tool } from './helpers.ts'

const s = STRINGS.en
const UPRIGHT = { width: 393, height: 659 }
const SIDEWAYS = { width: 734, height: 340 }
const GAME_KEY = 'mahjong.game.v1'

/** The game as the board shows it: every tile's id, name and whether it is free. */
const board = (page: Page) =>
  page.locator('.tile').evaluateAll((els) => els.map((el) => `${el.getAttribute('data-id')}:${el.getAttribute('aria-label')}:${el.getAttribute('data-free')}`))
const saved = (page: Page) => page.evaluate((k) => localStorage.getItem(k), GAME_KEY)
/** Whether the tiles stand in two groups with an empty strip from top to bottom between them (wider than the gap between two columns). */
const isSplit = (page: Page) =>
  page.locator('.tile').evaluateAll((els) => {
    const boxes = els.map((el) => el.getBoundingClientRect()).sort((a, b) => a.left - b.left)
    let end = boxes[0]?.right ?? 0
    for (const b of boxes) {
      if (b.left > end + b.width / 5) return true
      end = Math.max(end, b.right)
    }
    return false
  })

test.skip(({ viewport }) => viewport !== null && viewport.width > viewport.height, 'these tests turn the screen themselves')

for (const layout of ['easy2', 'medium2', 'hard2']) {
  test(`${layout}: turning the phone mid-game splits the board and changes nothing in the game`, async ({ page }) => {
    test.slow()
    await page.setViewportSize(UPRIGHT)
    await page.goto(`/?layout=${layout}&seed=7`)
    for (let i = 0; i < 3; i++) await playHintedPair(page)
    const ring = await hintPair(page)
    const before = await board(page)
    const text = await saved(page)
    expect(await isSplit(page)).toBe(false)

    await page.setViewportSize(SIDEWAYS)
    await expect.poll(() => isSplit(page)).toBe(true)
    expect(await board(page)).toEqual(before)
    expect(await saved(page)).toBe(text)
    expect(await hintPair(page)).toEqual(ring)

    // A pair played sideways, then undo upright past the turn.
    const left = await tilesLeft(page)
    await tileById(page, ring[0]).tap()
    await tileById(page, ring[1]).tap()
    await skipTileCard(page)
    await page.setViewportSize(UPRIGHT)
    await expect.poll(() => isSplit(page)).toBe(false)
    expect(await tilesLeft(page)).toBe(left - 2)
    await tool(page, s.undo).tap()
    expect(await board(page)).toEqual(before)
    for (let i = 0; i < 3; i++) await tool(page, s.undo).tap()
    await expect(tool(page, s.undo)).toBeDisabled()

    // A reload sideways brings the same game back.
    const start = await board(page)
    await page.setViewportSize(SIDEWAYS)
    await page.goto('/')
    await expect.poll(() => isSplit(page)).toBe(true)
    expect(await board(page)).toEqual(start)
  })
}

test('turning the phone while a tile card flies or shows leaves the board right', async ({ page }) => {
  await page.setViewportSize(UPRIGHT)
  await page.goto('/?layout=medium2&seed=7')
  for (const size of [SIDEWAYS, UPRIGHT]) {
    const [a, b] = await hintPair(page)
    const rest = (await board(page)).length - 2
    await tileById(page, a).tap()
    await tileById(page, b).tap()
    await expect(page.getByTestId('tile-card')).toBeAttached()
    await page.setViewportSize(size)
    await expect(page.getByTestId('tile-card-layer')).toHaveCount(0, { timeout: 3000 })
    await expect(page.locator('.tile')).toHaveCount(rest)
    expect(await isSplit(page)).toBe(size === SIDEWAYS)
    await expect(page.locator('main')).not.toHaveAttribute('inert')
  }
  await tool(page, s.undo).tap()
  await tool(page, s.undo).tap()
  expect(await tilesLeft(page)).toBe(72)
})

test('turning the phone with a sheet open keeps the sheet and the game', async ({ page }) => {
  await page.setViewportSize(UPRIGHT)
  await page.goto('/?layout=hard2&seed=7')
  await playHintedPair(page)
  const before = await board(page)
  await tool(page, s.menu).tap()
  await sheetButton(page, s.settings).tap()
  await page.setViewportSize(SIDEWAYS)
  await expect(sheet(page)).toHaveAccessibleName(s.settings)
  await page.keyboard.press('Escape')
  await expect(sheet(page)).toHaveCount(0)
  expect(await isSplit(page)).toBe(true)
  expect(await board(page)).toEqual(before)
})
