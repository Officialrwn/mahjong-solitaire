import { expect, test, type Page } from '@playwright/test'
import { nearlyWon, node, openSave, tapPair, wonUpTo } from './levelHelpers.ts'
import { LANGS, STRINGS, status, tool } from './helpers.ts'

test.use({ serviceWorkers: 'block' })

const map = (page: Page) => page.getByTestId('map')

for (const lang of LANGS) {
  const text = STRINGS[lang]
  test(`the map in ${lang}: names, texts and targets large enough, nothing cut off, the current level in view`, async ({ page }) => {
    await openSave(page, { levels: wonUpTo(12) }, lang)
    await expect(map(page).getByRole('heading', { level: 1 })).toHaveText(text.boardBridge)
    await expect(page.getByTestId('map-stars')).toContainText(text.starsCount.replace('{{n}}', '36').replace('{{total}}', '150'))
    await expect(node(page, 7)).toHaveAccessibleName(`${text.level.replace('{{n}}', '7')}, ${text.stars.replace('{{n}}', '3')}`)
    // Its stars are drawn below the tile, not cut off by it.
    expect(await node(page, 7).evaluate((el) => getComputedStyle(el).overflow)).toBe('visible')
    await expect(node(page, 14)).toHaveAccessibleName(`${text.level.replace('{{n}}', '14')}, ${text.locked}`)
    await expect(tool(page, text.playLevel.replace('{{n}}', '13'))).toBeVisible()
    for (const size of [page.viewportSize(), { width: 320, height: 568 }, { width: 568, height: 320 }]) {
      if (!size) continue
      await page.setViewportSize(size)
      await page.evaluate(() => document.fonts.ready)
      await expect(node(page, 13)).toBeInViewport({ ratio: 1 })
      expect(await problems(page), `${size.width}×${size.height}`).toEqual([])
    }
    await node(page, 1).scrollIntoViewIfNeeded()
    await expect(node(page, 1)).toBeInViewport({ ratio: 1 })
  })

  test(`the win card of a level in ${lang} fits without scrolling`, async ({ page }) => {
    for (const [width, height] of [[393, 659], [375, 553], [734, 340]] as const) {
      await page.setViewportSize({ width, height })
      const { text: game, pairs } = nearlyWon(8, 1, { hintsUsed: 5 })
      await openSave(page, { game, levels: wonUpTo(7) }, lang)
      await tapPair(page, pairs[0])
      await expect(page.getByTestId('win-card')).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      const over = await page.locator('.done').evaluate((el) => [el.scrollHeight - el.clientHeight, el.scrollWidth - el.clientWidth])
      expect(over, `${width}×${height}`).toEqual([0, 0])
    }
  })

  for (const [width, height] of [[320, 568], [375, 553], [393, 659], [568, 320]] as const) {
    test(`the status line of a level stays on one line at ${width}×${height} in ${lang}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      for (const timer of [false, true]) {
        await openSave(page, { game: nearlyWon(100, 72).text.replace('61000', String(104 * 60_000)), settings: { timer } }, lang)
        await page.evaluate(() => document.fonts.ready)
        await tool(page, text.menu).tap()
        await page.evaluate((pairs) => {
          const spans = document.querySelectorAll('.status > span:not(.sr-only)')
          if (spans[1]) spans[1].textContent = pairs
        }, text.pairsShort_other.replace('{{count}}', '20'))
        expect((await status(page).boundingBox())?.height, `timer ${timer}`).toBe(28)
        const cut = await status(page).evaluate((el) => el.scrollWidth > el.clientWidth || [...el.children].some((c) => c.getBoundingClientRect().right > innerWidth))
        expect(cut).toBe(false)
      }
    })
  }
}

/** What is too small, cut off or off the screen on the map, as text. */
const problems = (page: Page) =>
  page.evaluate(() => {
    const out: string[] = []
    const scroller = document.querySelector('.mapscroll')
    if (!scroller) return ['no map']
    if (document.documentElement.scrollWidth > innerWidth || scroller.scrollWidth > scroller.clientWidth) out.push('wider than the screen')
    const area = scroller.getBoundingClientRect()
    for (const el of document.querySelectorAll('.app button')) {
      const r = el.getBoundingClientRect()
      if (r.width < 44 || r.height < 44) out.push(`"${el.textContent}" is too small`)
      if (r.left < 0 || r.right > innerWidth || (el.matches('.node') && r.right + 4 > area.right)) out.push(`"${el.textContent}" is off the screen`)
    }
    for (const el of document.querySelectorAll('.app h1, .app h2, .app b, .app i, .app .tbtn, .app .btn, .maphead [aria-hidden]')) {
      if (parseFloat(getComputedStyle(el).fontSize) < 16) out.push(`"${el.textContent}" is under 16 px`)
      const range = document.createRange()
      range.selectNodeContents(el)
      const words = range.getBoundingClientRect()
      if (words.left < 0 || words.right > innerWidth + 0.01) out.push(`"${el.textContent}" is cut off`)
    }
    return out
  })
