import { expect, test } from '@playwright/test'
import { LANGS, STRINGS, playHintedPair, sheet, sheetButton, status, tilesLeft, tool } from './helpers.ts'

const faces = (page: import('@playwright/test').Page) =>
  page.locator('.tile').evaluateAll((els) => els.map((el) => `${el.getAttribute('data-id')}:${el.getAttribute('aria-label')}`))

for (const lang of LANGS) {
  const s = STRINGS[lang]
  const other = STRINGS[lang === 'en' ? 'vi' : 'en']

  test.describe(`menus in ${lang}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/?layout=easy2&seed=7&lang=${lang}`)
      await expect(page.locator('html')).toHaveAttribute('lang', lang)
      await expect(page.locator('.tile')).toHaveCount(36)
    })

    test('Menu, New game, pick Medium, Start deals a Medium game', async ({ page }) => {
      await tool(page, s.menu).tap()
      await expect(sheet(page)).toHaveAccessibleName(s.menu)
      await sheetButton(page, s.newGame).tap()
      await expect(sheet(page)).toHaveAccessibleName(s.pick)
      const easy = sheet(page).getByRole('radio', { name: new RegExp(s.easy) })
      await expect(easy).toHaveAttribute('aria-checked', 'true')
      await expect(sheet(page)).toContainText(s.endNote)
      await expect(sheet(page).locator('[data-layout="hard2"]')).toContainText(s.normalD)
      await sheet(page).locator('[data-layout="medium2"]').tap()
      await expect(easy).toHaveAttribute('aria-checked', 'false')
      await sheetButton(page, s.start).tap()
      await expect(sheet(page)).toHaveCount(0)
      await expect(page.locator('.tile')).toHaveCount(72)
      await expect(status(page)).toContainText(s.medium)
      await expect(status(page)).toContainText(s.left.replace('{{n}}', '72'))
    })

    test('Menu, Restart this game restores the same deal', async ({ page }) => {
      const before = await faces(page)
      await playHintedPair(page, s.hint)
      await tool(page, s.menu).tap()
      await sheetButton(page, s.restart).tap()
      await expect(sheet(page)).toHaveCount(0)
      expect(await tilesLeft(page)).toBe(36)
      expect(await faces(page)).toEqual(before)
      await expect(tool(page, s.undo)).toBeDisabled()
    })

    test('the language switch changes all visible text at once', async ({ page }) => {
      await tool(page, s.menu).tap()
      await sheetButton(page, s.settings).tap()
      const keys = ['settings', 'language', 'big', 'bigD', 'free', 'freeD', 'sound', 'soundD', 'table', 'blue', 'light', 'timer', 'timerD', 'done', 'on', 'off', 'hint', 'undo', 'shuffle', 'easy'] as const
      const text = () => page.locator('body').innerText()
      for (const k of keys) expect(await text()).toContain(s[k])
      await sheet(page).getByRole('button', { name: lang === 'en' ? 'Tiếng Việt' : 'English' }).tap()
      await expect(page.locator('html')).toHaveAttribute('lang', lang === 'en' ? 'vi' : 'en')
      await expect(sheet(page)).toHaveAccessibleName(other.settings)
      const after = await text()
      for (const k of keys) {
        expect(after).toContain(other[k])
        if (s[k] !== other[k] && !other[k].includes(s[k])) expect(after, k).not.toContain(s[k])
      }
      await expect(status(page)).toContainText(other.left.replace('{{n}}', '36'))
      await expect(page.locator('.tile[data-id]').first()).toHaveAttribute('aria-label', /.+/)
    })

    test('table colour, large numbers and highlight free take effect at once', async ({ page }) => {
      await tool(page, s.menu).tap()
      await sheetButton(page, s.settings).tap()
      await sheet(page).getByRole('button', { name: s.blue, exact: true }).tap()
      await expect(page.getByTestId('app-root')).toHaveAttribute('data-table', 'blue')
      await sheet(page).getByRole('button', { name: s.light, exact: true }).tap()
      await expect(page.getByTestId('app-root')).toHaveAttribute('data-table', 'light')
      const big = sheet(page).getByRole('switch', { name: new RegExp(`^${s.big}`) })
      await expect(big).toHaveAttribute('aria-checked', 'false')
      await big.tap()
      await expect(big).toHaveAttribute('aria-checked', 'true')
      await expect(big).toContainText(s.on)
      await expect(page.locator('.tile svg > text[paint-order]').first()).toHaveAttribute('font-size', '24')
      await expect(page.locator('.tile.blk').first()).toBeAttached()
      await sheet(page).getByRole('switch', { name: new RegExp(`^${s.free}`) }).tap()
      await expect(page.locator('.tile.blk')).toHaveCount(0)
      await sheetButton(page, s.done).tap()
      await expect(sheet(page)).toHaveCount(0)
    })

    test('the timer is off by default; on, it shows m:ss counting up', async ({ page }) => {
      await page.clock.install()
      await page.goto(`/?layout=easy2&seed=7&lang=${lang}`)
      await expect(page.getByTestId('timer')).toHaveCount(0)
      await tool(page, s.menu).tap()
      await sheetButton(page, s.settings).tap()
      const timer = sheet(page).getByRole('switch', { name: new RegExp(`^${s.timer}`) })
      await expect(timer).toHaveAttribute('aria-checked', 'false')
      await timer.tap()
      await sheetButton(page, s.done).tap()
      await expect(page.getByTestId('timer')).toHaveText(/^\d+:\d\d$/)
      await page.clock.runFor(65_000)
      await expect(page.getByTestId('timer')).toHaveText(/^1:0\d$/)
    })

    test('sheets close on Escape and on the scrim, and focus goes back to the button', async ({ page }) => {
      await tool(page, s.menu).tap()
      await expect(sheet(page)).toBeVisible()
      await expect(sheetButton(page, s.newGame)).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(sheet(page)).toHaveCount(0)
      await expect(tool(page, s.menu)).toBeFocused()
      await tool(page, s.menu).tap()
      await sheetButton(page, s.settings).tap()
      await page.getByTestId('scrim').tap({ position: { x: 5, y: 5 } })
      await expect(sheet(page)).toHaveCount(0)
      await tool(page, s.menu).tap()
      await sheetButton(page, s.close).tap()
      await expect(sheet(page)).toHaveCount(0)
    })

    test('focus goes back to Menu after a chain of sheets closes', async ({ page }) => {
      await tool(page, s.menu).tap()
      await sheetButton(page, s.settings).tap()
      await sheetButton(page, s.done).tap()
      await expect(sheet(page)).toHaveCount(0)
      await expect(tool(page, s.menu)).toBeFocused()
      await tool(page, s.menu).tap()
      await sheetButton(page, s.newGame).tap()
      await expect(sheet(page)).toHaveAccessibleName(s.pick)
      await page.keyboard.press('Escape')
      await expect(sheet(page)).toHaveCount(0)
      await expect(tool(page, s.menu)).toBeFocused()
    })

    test('the timer holds while Settings is open', async ({ page }) => {
      await page.clock.install()
      await page.goto(`/?layout=easy2&seed=7&lang=${lang}`)
      await tool(page, s.menu).tap()
      await sheetButton(page, s.settings).tap()
      await sheet(page).getByRole('switch', { name: new RegExp(`^${s.timer}`) }).tap()
      const timer = page.getByTestId('timer')
      const before = await timer.innerText()
      await page.clock.runFor(2_500)
      await expect(timer).toHaveText(before)
      await sheetButton(page, s.done).tap()
      await page.clock.runFor(2_500)
      await expect(timer).not.toHaveText(before)
    })
  })
}
