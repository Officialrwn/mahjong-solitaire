import { expect, test, type Page } from '@playwright/test'
import { nearlyWon, openSave, tapPair } from './levelHelpers.ts'
import {
  LANGS, STRINGS, hintPair, playHintedPair, playToWin, sheet, sheetButton, skipTileCard, status, tileById, tilesLeft, tool, type Strings,
} from './helpers.ts'

/** Stops the installed fake clock (a little ahead, so hint rings and toasts have run out). */
async function pauseClock(page: Page) {
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 5_000)
}

/** Plays hinted pairs (shuffling when stuck) until one pair is left; returns its ids. */
async function playToLastPair(page: Page, s: Strings): Promise<[string, string]> {
  for (let turn = 0; turn < 10 && (await tilesLeft(page)) > 2; turn++) {
    await expect(page.locator('.tile.going')).toHaveCount(0)
    if (await page.getByTestId('sheet-stuck').isVisible()) await sheetButton(page, s.shuffle).tap()
    else await playHintedPair(page, s.hint)
  }
  await expect(page.locator('.tile.going')).toHaveCount(0)
  if (await page.getByTestId('sheet-stuck').isVisible()) await sheetButton(page, s.shuffle).tap()
  return hintPair(page, s.hint)
}

for (const lang of LANGS) {
  const s = STRINGS[lang]

  test.describe(`end states in ${lang}`, () => {
    test('playing Easy to the end shows the win card, which leads to the map', async ({ page }) => {
      test.slow()
      await page.goto(`/?layout=easy2&seed=7&lang=${lang}`)
      await playToWin(page, s)
      const card = page.getByTestId('win-card')
      await expect(card.getByRole('heading')).toHaveText(s.win)
      await expect(card).toContainText(s.winSub)
      await expect(card).toContainText(`${s.easy} · 36`)
      await expect(card).toContainText(s.hintsUsed)
      await expect(page.getByTestId('win-time')).toHaveCount(0)
      await expect(card).not.toContainText(s.nextLevel)
      await expect(status(page)).toContainText(s.easy)
      await card.getByRole('button', { name: s.map }).tap()
      await expect(card).toHaveCount(0)
      await expect(page.getByTestId('map')).toBeVisible()
      await expect(tool(page, s.playLevel.replace('{{n}}', '1'))).toBeVisible()
    })

    test('the win card shows the time when the timer is on', async ({ page }) => {
      test.slow()
      await page.goto(`/?board=stuck&lang=${lang}`)
      await tool(page, s.menu).tap()
      await sheetButton(page, s.settings).tap()
      await sheet(page).getByRole('switch', { name: new RegExp(`^${s.timer}`) }).tap()
      await sheetButton(page, s.done).tap()
      await expect(page.getByTestId('timer')).toHaveText(/^\d+:\d\d$/)
      await tileById(page, 8).tap()
      await tileById(page, 9).tap()
      await sheetButton(page, s.shuffle).tap()
      await expect(page.getByTestId('sheet-stuck')).toHaveCount(0)
      await playToWin(page, s)
      await expect(page.getByTestId('win-time')).toHaveText(/^\d+:\d\d$/)
      await expect(page.getByTestId('win-card')).toContainText(s.time)
    })

    test('No moves left with Shuffle: only its buttons close it', async ({ page }) => {
      await page.goto(`/?board=stuck&lang=${lang}`)
      await tileById(page, 8).tap()
      await tileById(page, 9).tap()
      const stuck = page.getByTestId('sheet-stuck')
      await expect(stuck).toBeVisible()
      await expect(stuck).toHaveAccessibleName(s.stuck)
      await expect(stuck).toContainText(s.stuckBody)
      await expect(sheetButton(page, s.shuffle)).toBeFocused()
      await page.keyboard.press('Escape')
      await page.getByTestId('scrim').tap({ position: { x: 5, y: 5 } })
      await expect(stuck).toBeVisible()
      await sheetButton(page, s.shuffle).tap()
      await expect(stuck).toHaveCount(0)
      await expect(page.getByTestId('toast')).toHaveText(s.shuffled)
      expect(await tilesLeft(page)).toBe(8)
    })

    test('No moves left when no shuffle can help: Undo, Restart and Map', async ({ page }) => {
      await page.goto(`/?board=noShuffle&lang=${lang}`)
      const stuck = page.getByTestId('sheet-stuck')
      const matchPair = async () => {
        await tileById(page, 2).tap()
        await tileById(page, 3).tap()
        await expect(stuck).toBeVisible()
      }
      await matchPair()
      await expect(stuck).toContainText(s.noShuffleBody)
      await expect(sheetButton(page, s.shuffle)).toHaveCount(0)
      await sheetButton(page, s.undoLast).tap()
      await expect(stuck).toHaveCount(0)
      expect(await tilesLeft(page)).toBe(4)
      await matchPair()
      await sheetButton(page, s.restart).tap()
      await expect(stuck).toHaveCount(0)
      expect(await tilesLeft(page)).toBe(4)
      await expect(tool(page, s.undo)).toBeDisabled()
      await matchPair()
      await sheetButton(page, s.map).tap()
      await expect(sheet(page)).toHaveCount(0)
      await expect(page.getByTestId('map')).toBeVisible()
    })

    test('Restart from No moves left puts focus on Menu', async ({ page }) => {
      await page.goto(`/?board=noShuffle&lang=${lang}`)
      await tileById(page, 2).tap()
      await tileById(page, 3).tap()
      await sheetButton(page, s.restart).tap()
      await expect(page.getByTestId('sheet-stuck')).toHaveCount(0)
      await expect(tool(page, s.menu)).toBeFocused()
    })

    test('Restart puts focus on Menu, however soon after the sheet opens it is pressed', async ({ page }) => {
      for (const wait of [0, 50, 100, 150, 200, 300]) {
        await page.goto(`/?board=noShuffle&lang=${lang}`)
        // Pressed from inside the page: a tap from here takes too long to land while the tile card still fades.
        await page.evaluate(([name, ms]) => {
          new MutationObserver((_, observer) => {
            const button = [...document.querySelectorAll<HTMLElement>('[data-testid="sheet-stuck"] button')].find((b) => b.textContent === name)
            if (!button) return
            observer.disconnect()
            setTimeout(() => button.click(), ms)
          }).observe(document.body, { subtree: true, childList: true })
        }, [s.restart, wait] as const)
        await tileById(page, 2).tap()
        await tileById(page, 3).tap()
        await expect(tool(page, s.undo)).toBeEnabled()
        await expect(tool(page, s.undo)).toBeDisabled()
        await expect(page.getByTestId('tile-card-layer')).toHaveCount(0)
        await expect(tool(page, s.menu), `${wait} ms after the sheet opened`).toBeFocused()
      }
    })

    test('the Shuffle button on a board with a free pair that cannot be shuffled shows a toast, no sheet', async ({ page }) => {
      await page.goto(`/?board=noShuffle&lang=${lang}`)
      await tool(page, s.shuffle).tap()
      await expect(page.getByTestId('toast')).toHaveText(s.cantShuffle)
      await expect(sheet(page)).toHaveCount(0)
      expect(await tilesLeft(page)).toBe(4)
    })

    test('a double tap on Next level does not reach the board', async ({ page }) => {
      await page.clock.install()
      const { text, pairs } = nearlyWon(3)
      await openSave(page, { game: text, levels: { 1: 3, 2: 3 } }, lang)
      await tapPair(page, pairs[0])
      await expect(page.getByTestId('win-card')).toBeVisible()
      await pauseClock(page)
      const card = page.getByTestId('win-card')
      const box = await card.getByRole('button', { name: s.nextLevel }).boundingBox()
      if (!box) throw new Error('no Next level button')
      const x = box.x + box.width / 2
      const y = box.y + box.height / 2
      await page.touchscreen.tap(x, y)
      await expect(card).toHaveCount(0)
      await expect(page.locator('.tile')).toHaveCount(144)
      const under = await page.locator('.tile').evaluateAll(
        (tiles, [px, py]) =>
          tiles.some((el) => {
            const r = el.getBoundingClientRect()
            return px !== undefined && py !== undefined && px > r.left && px < r.right && py > r.top && py < r.bottom
          }),
        [x, y],
      )
      expect(under, 'a tile sits where Next level was').toBe(true)
      await page.touchscreen.tap(x, y)
      await page.clock.runFor(50)
      await expect(page.getByTestId('toast')).toHaveCount(0)
      await expect(page.locator('.tile.shake-a, .tile.shake-b, .tile.sel')).toHaveCount(0)
    })

    test('closing a sheet while the last pair fades leaves the win card working', async ({ page }) => {
      await page.clock.install()
      await page.goto(`/?board=stuck&lang=${lang}`)
      await tileById(page, 8).tap()
      await tileById(page, 9).tap()
      await sheetButton(page, s.shuffle).tap()
      const [a, b] = await playToLastPair(page, s)
      await pauseClock(page)
      await tileById(page, a).tap()
      await tileById(page, b).tap()
      // The tile card's skip fade runs on the real clock; the pair's 240 ms fade waits for the fake one.
      await skipTileCard(page)
      await tool(page, s.menu).tap()
      await page.keyboard.press('Escape')
      await expect(sheet(page)).toHaveCount(0)
      // The 240 ms fade ends inside the 300 ms quiet window that closing the sheet started.
      await page.clock.runFor(260)
      const card = page.getByTestId('win-card')
      await expect(card).toBeVisible()
      await page.clock.runFor(1000)
      await expect(page.locator('main')).not.toHaveClass(/quiet/)
      await card.getByRole('button', { name: s.map }).tap()
      await expect(card).toHaveCount(0)
      await expect(page.getByTestId('map')).toBeVisible()
    })
  })
}
