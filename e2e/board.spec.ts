import { expect, test, type Page } from '@playwright/test'

const SEED = 7
const status = (page: Page) => page.getByTestId('status')
const tool = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const tileById = (page: Page, id: string) => page.locator(`.tile[data-id="${id}"]`)

async function tilesLeft(page: Page): Promise<number> {
  const m = /(\d+) tiles left/.exec(await status(page).innerText())
  return m ? Number(m[1]) : 0
}

/** Shows a hint and returns the two ids it rings. */
async function hintPair(page: Page): Promise<[string, string]> {
  await tool(page, 'Hint').tap()
  const ringed = page.locator('.tile.hint')
  await expect(ringed).toHaveCount(2)
  const [a, b] = await ringed.evaluateAll((els) => els.map((el) => el.getAttribute('data-id') ?? ''))
  return [a ?? '', b ?? '']
}

async function playHintedPair(page: Page) {
  const before = await tilesLeft(page)
  const [a, b] = await hintPair(page)
  await tileById(page, a).tap()
  await tileById(page, b).tap()
  await expect(status(page)).not.toContainText(`${before} tiles left`)
}

test.beforeEach(async ({ page }) => {
  await page.goto(`/?layout=easy&seed=${SEED}`)
  await expect(status(page)).toContainText('36 tiles left')
})

test('plays a whole Easy game by tapping hinted pairs until the win shows', async ({ page }) => {
  for (let turn = 0; turn < 60 && (await status(page).getAttribute('data-state')) !== 'won'; turn++) {
    if ((await status(page).getAttribute('data-state')) === 'stuck') await tool(page, 'Shuffle').tap()
    else await playHintedPair(page)
  }
  await expect(status(page)).toHaveAttribute('data-state', 'won')
  await expect(status(page)).toContainText('You win!')
  await expect(page.locator('.tile')).toHaveCount(0)
  await expect(tool(page, 'Hint')).toBeDisabled()
})

test('a blocked tap shakes the tile and says why', async ({ page }) => {
  const blocked = page.locator('.tile[data-free="false"]').first()
  await blocked.tap({ position: { x: 6, y: 6 } })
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
    expect(bar.width).toBe(128)
    expect(bar.x).toBeGreaterThanOrEqual(board.x + board.width)
  } else {
    expect(bar.y).toBeGreaterThanOrEqual(board.y + board.height)
    expect(bar.y + bar.height).toBe(viewport.height)
  }
  for (const b of await page.locator('.tbtn').all()) expect((await b.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(66)
})

test.describe('timers', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install()
    await page.clock.pauseAt(Date.now() + 1000)
  })

  test('a blocked-tap toast stays its full time through a later match', async ({ page }) => {
    await page.locator('.tile[data-free="false"]').first().tap({ position: { x: 6, y: 6 } })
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
    const [c, d] = await hintPair(page)
    await tileById(page, c).tap()
    await tileById(page, d).tap()
    await page.locator('.tile[data-free="false"]').first().tap({ position: { x: 6, y: 6 } })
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
