import { expect, test, type Locator, type Page } from '@playwright/test'
import { LANGS, STRINGS, playToWin, sheet, sheetButton, tileById, tool } from './helpers.ts'

const SIZES = [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 320, height: 568 },
]
const LAYOUTS = ['easy2', 'medium2', 'hard2']

test('the page cannot be pinch-zoomed', async ({ page }) => {
  await page.goto('/?layout=easy2&seed=7')
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /maximum-scale=1, user-scalable=no/)
  const prevented = await page.evaluate(`['gesturestart', 'gesturechange'].map((type) => {
    const e = new Event(type, { bubbles: true, cancelable: true })
    document.body.dispatchEvent(e)
    return e.defaultPrevented
  })`)
  expect(prevented).toEqual([true, true])
})

for (const size of SIZES) {
  for (const layout of LAYOUTS) {
    test(`${layout} at ${size.width}×${size.height} fits without page scroll`, async ({ page }) => {
      await page.setViewportSize(size)
      await page.goto(`/?layout=${layout}&seed=7`)
      await expect(page.getByTestId('board')).toBeVisible()
      const fits = await page.evaluate(`(() => {
        const s = document.scrollingElement
        return s.scrollHeight <= innerHeight && s.scrollWidth <= innerWidth
      })()`)
      expect(fits).toBe(true)
      const box = await page.getByTestId('board').boundingBox()
      if (!box) throw new Error('no board')
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await page.mouse.wheel(300, 600)
      await page.evaluate('window.scrollTo(200, 400)')
      expect(await page.evaluate('[scrollX, scrollY]')).toEqual([0, 0])
    })
  }
}

const SHEETS: readonly [string, (page: Page) => Promise<void>][] = [
  ['menu', async (page) => { await page.locator('.tbtn').first().tap() }],
  ['settings', async (page) => { await page.locator('.tbtn').first().tap(); await page.locator('.sheet .btn').nth(2).tap() }],
  ['new game', async (page) => { await page.locator('.tbtn').first().tap(); await page.locator('.sheet .btn').first().tap() }],
]

for (const size of SIZES) {
  for (const [name, open] of SHEETS) {
    test(`the ${name} sheet at ${size.width}×${size.height} keeps the page from scrolling`, async ({ page }) => {
      await page.setViewportSize(size)
      await page.goto('/?layout=hard2&seed=7&lang=vi')
      await open(page)
      await expect(page.getByRole('dialog')).toBeVisible()
      const fits = await page.evaluate(`(() => {
        const s = document.scrollingElement
        return s.scrollHeight <= innerHeight && s.scrollWidth <= innerWidth
      })()`)
      expect(fits).toBe(true)
      await page.evaluate('window.scrollTo(200, 400)')
      expect(await page.evaluate('[scrollX, scrollY]')).toEqual([0, 0])
      const box = await page.getByRole('dialog').boundingBox()
      if (!box) throw new Error('no sheet')
      expect(box.y).toBeGreaterThanOrEqual(0)
      expect(box.y + box.height).toBeLessThanOrEqual(size.height)
    })
  }
}

const SMALL = [
  { width: 568, height: 320 },
  { width: 320, height: 568 },
]

/** The box is inside the viewport, or its scroll container scrolls to show all of it; the page never scrolls. */
async function fitsOrScrolls(page: Page, box: Locator, scroller: Locator, size: { width: number; height: number }) {
  const pageFits = await page.evaluate(`(() => {
    const s = document.scrollingElement
    return s.scrollHeight <= innerHeight && s.scrollWidth <= innerWidth
  })()`)
  expect(pageFits).toBe(true)
  await scroller.evaluate((el) => el.scrollTo(0, 0))
  const b = await box.boundingBox()
  if (!b) throw new Error('no box')
  expect(b.y).toBeGreaterThanOrEqual(0)
  expect(b.x).toBeGreaterThanOrEqual(0)
  expect(b.x + b.width).toBeLessThanOrEqual(size.width)
  if (b.y + b.height > size.height) {
    const scrolls = await scroller.evaluate((el) => el.scrollHeight > el.clientHeight)
    expect(scrolls).toBe(true)
  }
}

for (const size of SMALL) {
  for (const lang of LANGS) {
    const s = STRINGS[lang]
    test(`the stuck sheet and win card at ${size.width}×${size.height} in ${lang} with the timer fit or scroll inside`, async ({ page }) => {
      test.slow()
      await page.setViewportSize(size)
      await page.goto(`/?board=stuck&lang=${lang}`)
      await tool(page, s.menu).tap()
      await sheetButton(page, s.settings).tap()
      await sheet(page).getByRole('switch', { name: new RegExp(`^${s.timer}`) }).tap()
      await sheetButton(page, s.done).tap()
      await tileById(page, 8).tap()
      await tileById(page, 9).tap()
      const stuck = page.getByTestId('sheet-stuck')
      await expect(stuck).toBeVisible()
      await fitsOrScrolls(page, stuck, stuck, size)
      await sheetButton(page, s.shuffle).tap()
      await playToWin(page, s)
      await expect(page.getByTestId('win-time')).toBeVisible()
      await fitsOrScrolls(page, page.getByTestId('win-card'), page.locator('.done'), size)
    })
  }
}
