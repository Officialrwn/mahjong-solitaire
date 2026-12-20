import { expect, test } from '@playwright/test'
import { LANGS, STRINGS, playToWin, sheet, sheetButton, status, tileById, tilesLeft, tool } from './helpers.ts'

for (const lang of LANGS) {
  const s = STRINGS[lang]

  test.describe(`end states in ${lang}`, () => {
    test('playing Easy to the end shows the win card; Choose a layout and Play again', async ({ page }) => {
      test.slow()
      await page.goto(`/?layout=easy&seed=7&lang=${lang}`)
      await playToWin(page, s)
      const card = page.getByTestId('win-card')
      await expect(card.getByRole('heading')).toHaveText(s.win)
      await expect(card).toContainText(s.winSub)
      await expect(card).toContainText(`${s.easy} · 36`)
      await expect(card).toContainText(s.hintsUsed)
      await expect(page.getByTestId('win-time')).toHaveCount(0)
      await card.getByRole('button', { name: s.chooseLayout }).tap()
      await expect(sheet(page)).toHaveAccessibleName(s.pick)
      await expect(sheet(page)).not.toContainText(s.endNote)
      await sheetButton(page, s.close).tap()
      await card.getByRole('button', { name: s.playAgain }).tap()
      await expect(card).toHaveCount(0)
      await expect(page.locator('.tile')).toHaveCount(36)
      await expect(status(page)).toContainText(s.easy)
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

    test('No moves left when no shuffle can help: Undo, Restart and New game', async ({ page }) => {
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
      await sheetButton(page, s.newGame).tap()
      await expect(sheet(page)).toHaveAccessibleName(s.pick)
      await sheetButton(page, s.start).tap()
      await expect(page.locator('.tile')).toHaveCount(36)
    })

    test('the Shuffle button on a board with a free pair that cannot be shuffled shows a toast, no sheet', async ({ page }) => {
      await page.goto(`/?board=noShuffle&lang=${lang}`)
      await tool(page, s.shuffle).tap()
      await expect(page.getByTestId('toast')).toHaveText(s.cantShuffle)
      await expect(sheet(page)).toHaveCount(0)
      expect(await tilesLeft(page)).toBe(4)
    })

    test('a double tap on Play again does not reach the board', async ({ page }) => {
      await page.goto(`/?board=stuck&lang=${lang}`)
      await tileById(page, 8).tap()
      await tileById(page, 9).tap()
      await sheetButton(page, s.shuffle).tap()
      await playToWin(page, s)
      const again = page.getByTestId('win-card').getByRole('button', { name: s.playAgain })
      const box = await again.boundingBox()
      if (!box) throw new Error('no Play again button')
      const x = box.x + box.width / 2
      const y = box.y + box.height / 2
      await page.touchscreen.tap(x, y)
      await page.waitForTimeout(60)
      await page.touchscreen.tap(x, y)
      await expect(page.getByTestId('win-card')).toHaveCount(0)
      await expect(page.locator('.tile')).toHaveCount(36)
      await page.waitForTimeout(150)
      await expect(page.getByTestId('toast')).toHaveCount(0)
      await expect(page.locator('.tile.shake-a, .tile.shake-b, .tile.sel')).toHaveCount(0)
    })
  })
}
