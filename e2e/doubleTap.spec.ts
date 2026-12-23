import { expect, test, type Locator, type Page } from '@playwright/test'
import { GAME_KEY, SETTINGS_KEY, nearlyWon, node, openSave, wonUpTo } from './levelHelpers.ts'
import { STRINGS, sheet, sheetButton, status, tileById, tilesLeft, tool } from './helpers.ts'

test.use({ serviceWorkers: 'block' })

const s = STRINGS.en
const SIZES = [[393, 659], [375, 553], [734, 340]] as const
type Spot = readonly [number, number]

/** Level 9 in progress with 60 tiles left, on a clock that stands still, so the time between two taps is exact. */
async function openGame(page: Page, [width, height]: readonly [number, number]) {
  await page.setViewportSize({ width, height })
  await page.clock.install()
  await openSave(page, { game: nearlyWon(9, 30).text, levels: wonUpTo(8) })
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000)
}

async function middle(of: Locator): Promise<Spot> {
  const box = await of.boundingBox()
  if (!box) throw new Error('not on the screen')
  return [box.x + box.width / 2, box.y + box.height / 2]
}

/** Two taps in the same spot, `ms` apart, the second on what the first one opened. */
async function doubleTap(page: Page, [x, y]: Spot, ms: number, opened: Locator) {
  await page.touchscreen.tap(x, y)
  await expect(opened).toBeVisible()
  await page.clock.runFor(ms)
  await page.touchscreen.tap(x, y)
  await page.clock.runFor(1000)
}

async function toMap(page: Page) {
  await tool(page, s.menu).tap()
  await page.clock.runFor(1000)
  await sheetButton(page, s.map).tap()
  await page.clock.runFor(1000)
}

const counts = (page: Page) =>
  page.evaluate((k) => {
    const { game } = JSON.parse(localStorage.getItem(k) ?? '{}')
    return { level: game.level, hints: game.hintsUsed, undos: game.undosUsed, moves: game.history.length }
  }, GAME_KEY)

for (const size of SIZES) {
  const at = size.join('×')

  test(`a double tap on a finished level only asks, at ${at}`, async ({ page }) => {
    await openGame(page, size)
    await toMap(page)
    await node(page, 7).tap()
    const start = await middle(sheetButton(page, s.start))
    await page.keyboard.press('Escape')
    await page.clock.runFor(1000)
    // Level 7 right where the Start button will be.
    await node(page, 7).evaluate((el, y) => {
      const r = el.getBoundingClientRect()
      document.querySelector('.mapscroll')?.scrollBy(0, r.top + r.height / 2 - y)
    }, start[1])
    for (const ms of [80, 150, 250, 400]) {
      const spot = await middle(node(page, 7))
      expect(Math.abs(spot[1] - start[1])).toBeLessThan(20)
      await doubleTap(page, spot, ms, sheetButton(page, s.start))
      await expect(page.getByTestId('sheet-start'), `${ms} ms`).toBeVisible()
      expect((await counts(page)).level).toBe(9)
      await page.keyboard.press('Escape')
      await page.clock.runFor(1000)
    }
    await doubleTap(page, await middle(node(page, 7)), 400, sheetButton(page, s.start))
    await page.touchscreen.tap(...start)
    await expect(status(page)).toContainText('Level 7')
  })

  test(`a double tap on Continue presses nothing on the board, at ${at}`, async ({ page }) => {
    test.slow()
    await openGame(page, size)
    const before = await counts(page)
    await toMap(page)
    const box = await tool(page, s.playLevel.replace('{{n}}', '9')).boundingBox()
    if (!box) throw new Error('no Play button')
    const along = size[0] > size[1]
    for (const part of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      const spot: Spot = along ? [box.x + box.width / 2, box.y + box.height * part] : [box.x + box.width * part, box.y + box.height / 2]
      for (const ms of [60, 150, 250, 400]) {
        await doubleTap(page, spot, ms, page.getByTestId('board'))
        await expect(sheet(page), `${part} of the button, ${ms} ms`).toHaveCount(0)
        expect(await counts(page), `${part} of the button, ${ms} ms`).toEqual(before)
        await toMap(page)
      }
    }
  })

  test(`a double tap on a sheet or on what opens it presses nothing behind or on it, at ${at}`, async ({ page }) => {
    await openGame(page, size)
    const before = await counts(page)
    await doubleTap(page, await middle(tool(page, s.menu)), 250, page.getByTestId('sheet-menu'))
    await expect(page.getByTestId('sheet-menu')).toBeVisible()
    const settings = await page.evaluate((k) => localStorage.getItem(k), SETTINGS_KEY)
    await doubleTap(page, await middle(sheetButton(page, s.settings)), 250, page.getByTestId('sheet-settings'))
    await expect(page.getByTestId('sheet-settings')).toBeVisible()
    expect(await page.evaluate((k) => localStorage.getItem(k), SETTINGS_KEY)).toBe(settings)
    await sheetButton(page, s.done).tap()
    await page.clock.runFor(1000)
    await tool(page, s.menu).tap()
    await page.clock.runFor(1000)
    const close = await sheetButton(page, s.close).boundingBox()
    if (!close) throw new Error('no Close button')
    // Its lower edge: upright the button bar lies behind it.
    const y = Math.min(close.y + close.height, size[1]) - 3
    for (const part of [0.1, 0.4, 0.6, 0.9]) {
      await page.touchscreen.tap(close.x + close.width * part, y)
      await expect(sheet(page)).toHaveCount(0)
      await page.clock.runFor(350)
      if (await touchesTile(page, [close.x + close.width * part, y])) await page.clock.runFor(1000)
      else await page.touchscreen.tap(close.x + close.width * part, y)
      await page.clock.runFor(1000)
      await expect(sheet(page), `${part} of Close`).toHaveCount(0)
      expect(await counts(page), `${part} of Close`).toEqual(before)
      await tool(page, s.menu).tap()
      await page.clock.runFor(1000)
    }
    await doubleTap(page, await middle(sheetButton(page, s.map)), 400, page.getByTestId('map'))
    await expect(page.getByTestId('map')).toBeVisible()
    await expect(sheet(page)).toHaveCount(0)
  })
}

const touchesTile = (page: Page, spot: Spot) => page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('.tile') !== null, spot)

test('Start works at once from the keyboard, for a screen reader, and for a tap elsewhere on it', async ({ page }) => {
  await openGame(page, [375, 553])
  const ways: (() => Promise<void>)[] = [
    () => page.keyboard.press('Enter'),
    () => sheetButton(page, s.start).evaluate((el) => (el instanceof HTMLElement ? el.click() : undefined)),
    async () => {
      const box = await sheetButton(page, s.start).boundingBox()
      if (box) await page.touchscreen.tap(box.x + box.width - 20, box.y + box.height / 2)
    },
  ]
  for (const start of ways) {
    await toMap(page)
    const wanted = (await counts(page)).level === 7 ? 6 : 7
    await node(page, wanted).tap()
    await expect(sheetButton(page, s.start)).toBeFocused()
    await start()
    await expect(status(page)).toContainText(`Level ${wanted}`)
    await page.clock.runFor(1000)
  }
})

test('a tile takes a tap right after its board has settled, also where Continue was', async ({ page }) => {
  await openGame(page, [734, 340])
  await toMap(page)
  await node(page, 9).scrollIntoViewIfNeeded()
  const spot = await middle(node(page, 9))
  await page.touchscreen.tap(...spot)
  await expect(page.getByTestId('board')).toBeVisible()
  await page.clock.runFor(320)
  const free = await page.locator('.tile[data-free="true"]').first().getAttribute('data-id')
  await tileById(page, free ?? '').tap()
  await expect(page.locator('.tile.sel')).toHaveCount(1)
})

test('fast taps on after the last match do not press Next level; after a pause it works', async ({ page }) => {
  await page.setViewportSize({ width: 734, height: 340 })
  await page.clock.install()
  const { text, pairs } = nearlyWon(8)
  const next = page.getByTestId('win-card').getByRole('button', { name: s.nextLevel })
  /** Wins, tapping on in one spot every `ms`, a few times more once the win card shows. */
  const win = async (spot: Spot, ms: number) => {
    await openSave(page, { game: text, levels: wonUpTo(7) })
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000)
    for (const id of pairs[0] ?? []) await tileById(page, id).tap()
    for (let more = 5, taps = 0; more > 0 && taps < 60; taps++) {
      await page.touchscreen.tap(...spot)
      await page.clock.runFor(ms)
      if (await next.isVisible()) more--
      else await page.waitForTimeout(20)
    }
  }
  await win([4, 60], 100)
  const spot = await middle(next)
  for (const ms of [100, 220]) {
    await win(spot, ms)
    await expect(page.getByTestId('win-stars')).toBeVisible()
    await page.clock.runFor(600)
    await page.touchscreen.tap(...spot)
    await expect(status(page)).toContainText('Level 9')
    await page.clock.resume()
  }
})

test('tapping on where Shuffle comes up does not press it in the No moves left sheet', async ({ page }) => {
  await page.clock.install()
  await page.goto('/?board=stuck')
  const lose = async () => {
    await tileById(page, 8).tap()
    await tileById(page, 9).tap()
  }
  await lose()
  const spot = await middle(sheetButton(page, s.shuffle))
  await page.goto('/?board=stuck')
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000)
  await lose()
  for (let more = 4, taps = 0; more > 0 && taps < 60; taps++) {
    await page.touchscreen.tap(...spot)
    await page.clock.runFor(200)
    if (await page.getByTestId('sheet-stuck').isVisible()) more--
    else await page.waitForTimeout(20)
  }
  await expect(page.getByTestId('sheet-stuck')).toBeVisible()
  expect(await tilesLeft(page)).toBe(8)
})

test('Undo tapped on from the win card takes back a match each time', async ({ page }) => {
  await page.clock.install()
  const { text, pairs } = nearlyWon(8)
  await openSave(page, { game: text, levels: wonUpTo(7) })
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000)
  for (const id of pairs[0] ?? []) await tileById(page, id).tap()
  await expect(async () => {
    await page.clock.runFor(200)
    await expect(page.getByTestId('win-card')).toBeVisible({ timeout: 50 })
  }).toPass()
  await page.clock.runFor(1000)
  const spot = await middle(tool(page, s.undo))
  for (let taps = 1; taps <= 4; taps++) {
    await page.touchscreen.tap(...spot)
    await expect.poll(() => tilesLeft(page), `${taps} taps`).toBe(2 * taps)
    await page.clock.runFor(150)
  }
})
