import { expect, test } from '@playwright/test'

const SIZES = [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 320, height: 568 },
]
const LAYOUTS = ['easy', 'medium', 'turtle']

test('the page cannot be pinch-zoomed', async ({ page }) => {
  await page.goto('/?layout=easy&seed=7')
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

const SHEETS: readonly [string, (page: import('@playwright/test').Page) => Promise<void>][] = [
  ['menu', async (page) => { await page.locator('.tbtn').first().tap() }],
  ['settings', async (page) => { await page.locator('.tbtn').first().tap(); await page.locator('.sheet .btn').nth(2).tap() }],
  ['new game', async (page) => { await page.locator('.tbtn').first().tap(); await page.locator('.sheet .btn').first().tap() }],
]

for (const size of SIZES) {
  for (const [name, open] of SHEETS) {
    test(`the ${name} sheet at ${size.width}×${size.height} keeps the page from scrolling`, async ({ page }) => {
      await page.setViewportSize(size)
      await page.goto('/?layout=turtle&seed=7&lang=vi')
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
