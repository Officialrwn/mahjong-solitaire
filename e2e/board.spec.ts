import { expect, test } from '@playwright/test'
import { blockedTile, hintPair, playHintedPair, playToWin, skipTileCard, status, tileById, tool } from './helpers.ts'

const SEED = 7

test.beforeEach(async ({ page }) => {
  await page.goto(`/?layout=easy2&seed=${SEED}`)
  await expect(status(page)).toContainText('36 tiles left')
})

test('plays a whole Easy game by tapping hinted pairs until the win shows', async ({ page }) => {
  test.slow()
  await playToWin(page)
  await expect(status(page)).toHaveAttribute('data-state', 'won')
  await expect(status(page)).toContainText('You win!')
  await expect(page.locator('.tile')).toHaveCount(0)
  await expect(tool(page, 'Hint')).toBeDisabled()
})

test('a blocked tap shakes the tile and says why', async ({ page }) => {
  await page.goto(`/?layout=medium2&seed=${SEED}`)
  const blocked = await blockedTile(page)
  await blocked.tap()
  await expect(page.getByTestId('toast')).toHaveText(/This tile is blocked/)
  await expect(blocked).toHaveClass(/shake-/)
  await expect(page.locator('.tile.sel')).toHaveCount(0)
})

test('the toast is a polite status and the tool bar is not named Menu', async ({ page }) => {
  await tool(page, 'Shuffle').tap()
  await expect(page.getByTestId('toast')).toHaveAttribute('role', 'status')
  await expect(page.getByRole('navigation', { name: 'Game controls' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Menu' })).toHaveCount(0)
})

test('Undo restores the last pair', async ({ page }) => {
  await expect(tool(page, 'Undo')).toBeDisabled()
  const [a, b] = await hintPair(page)
  await tileById(page, a).tap()
  await tileById(page, b).tap()
  await expect(status(page)).toContainText('34 tiles left')
  await expect(tileById(page, a)).toHaveCount(0)
  await tool(page, 'Undo').tap()
  await expect(status(page)).toContainText('36 tiles left')
  await expect(tileById(page, a)).toBeVisible()
  await expect(tileById(page, b)).toBeVisible()
  await expect(tool(page, 'Undo')).toBeDisabled()
})

test('Shuffle keeps the tile count and re-deals the faces', async ({ page }) => {
  const faces = () => page.locator('.tile').evaluateAll((els) => els.map((el) => el.getAttribute('aria-label')))
  const before = await faces()
  await tool(page, 'Shuffle').tap()
  await expect(page.getByTestId('toast')).toHaveText(/Tiles shuffled/)
  await expect(page.locator('.tile')).toHaveCount(36)
  await expect(status(page)).toContainText('36 tiles left')
  expect(await faces()).not.toEqual(before)
})

test('pressing Hint twice keeps the same pair ringed', async ({ page }) => {
  const first = await hintPair(page)
  expect(await hintPair(page)).toEqual(first)
})

test('buttons sit at the bottom upright and in a right-hand column sideways', async ({ page }) => {
  const viewport = page.viewportSize()
  const bar = await page.locator('nav.tools').boundingBox()
  const board = await page.getByTestId('board').boundingBox()
  if (!viewport || !bar || !board) throw new Error('missing layout boxes')
  if (viewport.height < 560 && viewport.width > viewport.height) {
    expect(bar.width).toBe(104)
    expect(bar.x).toBeGreaterThanOrEqual(board.x + board.width)
  } else {
    expect(bar.y).toBeGreaterThanOrEqual(board.y + board.height)
    expect(bar.y + bar.height).toBe(viewport.height)
  }
  for (const b of await page.locator('.tbtn').all()) expect((await b.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44)
})

test.describe('timers', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install()
    await page.clock.pauseAt(Date.now() + 1000)
    // On the full Easy board every tile on top is free; Medium has blocked ones to tap.
    await page.goto(`/?layout=medium2&seed=${SEED}`)
  })

  test('a blocked-tap toast stays its full time through a later match', async ({ page }) => {
    await (await blockedTile(page)).tap()
    await expect(page.getByTestId('toast')).toHaveText(/This tile is blocked/)
    await playHintedPair(page)
    await page.clock.runFor(2000)
    await expect(page.getByTestId('toast')).toHaveText(/This tile is blocked/)
    await page.clock.runFor(1000)
    await expect(page.getByTestId('toast')).toHaveCount(0)
  })

  test('a second match or a toast inside the fade does not cut the first pair short', async ({ page }) => {
    const [a, b] = await hintPair(page)
    await tileById(page, a).tap()
    await tileById(page, b).tap()
    // The tile card's skip fade runs on the real clock; the pairs' 240 ms fades wait for the fake one.
    await skipTileCard(page)
    const [c, d] = await hintPair(page)
    await tileById(page, c).tap()
    await tileById(page, d).tap()
    await skipTileCard(page)
    await (await blockedTile(page)).tap()
    await expect(page.getByTestId('toast')).toHaveText(/This tile is blocked/)
    await expect(page.locator('.tile.going')).toHaveCount(4)
    await page.clock.runFor(300)
    await expect(page.locator('.tile.going')).toHaveCount(0)
  })

  test('pressing Hint again restarts the ring', async ({ page }) => {
    await hintPair(page)
    await page.clock.runFor(2000)
    await hintPair(page)
    await page.clock.runFor(2000)
    await expect(page.locator('.tile.hint')).toHaveCount(2)
    await page.clock.runFor(1400)
    await expect(page.locator('.tile.hint')).toHaveCount(0)
  })
})
