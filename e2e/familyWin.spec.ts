import { expect, test, type Page } from '@playwright/test'
import { STRINGS, playHintedPair, sheetButton, status } from './helpers.ts'
import { FAMILY_URL, card, matchHinted, playPairs, serveFamily } from './familyHelpers.ts'

// The family feature is on only in a build with FAMILY_PATH set.
test.use({ baseURL: FAMILY_URL })

const s = STRINGS.vi
const NAMES = [
  'Nguyễn Thị Phương Thảo', 'Phương', 'Trần Văn Bảo Long', 'Minh', 'Lan', 'Hoa', 'Cô Ba', 'Bảo', 'An', 'Tú',
  'Phạm Thị Ngọc Hương', 'Khánh', 'Thương', 'Đức Anh', 'Nguyệt',
]
const PHOTOS = ['minh.png', 'lan.png', 'hoa.png', 'coba.png', 'bao.png', 'an.png']
const BIG_FAMILY = {
  version: 1,
  people: NAMES.map((name, i) => ({ id: `p${i}`, name, relation: 'other', ...(i < PHOTOS.length ? { photo: PHOTOS[i] } : {}) })),
}
const SIZES = [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 320, height: 568 }]

/** Plays to the win card, closing each family card on the way. */
async function playToWinClosingCards(page: Page) {
  const win = page.getByTestId('win-card')
  for (let turn = 0; turn < 60 && !(await win.isVisible()); turn++) {
    await expect(page.locator('.tile.going')).toHaveCount(0)
    if (await card(page).isVisible()) {
      await expect(card(page)).toHaveAttribute('data-phase', 'open', { timeout: 6000 })
      await card(page).tap()
      await expect(card(page)).toHaveCount(0)
    } else if (await page.getByTestId('sheet-stuck').isVisible()) await sheetButton(page, s.shuffle).tap()
    else if ((await status(page).getAttribute('data-state')) !== 'won') await playHintedPair(page, s.hint)
  }
  await expect(win).toBeVisible()
}

/** Where a text wraps inside a word: the characters a line starts with, with no space on either side. */
const midWordBreaks = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((els) =>
    els.flatMap((el) => {
      const text = el.firstChild
      if (!(text instanceof Text)) return []
      const range = document.createRange()
      const out: string[] = []
      let top: number | null = null
      for (let i = 0; i < text.length; i++) {
        range.setStart(text, i)
        range.setEnd(text, i + 1)
        const r = range.getBoundingClientRect()
        if (r.width === 0) continue
        if (top !== null && r.top > top + 2 && text.data[i - 1] !== ' ' && text.data[i] !== ' ') out.push(`${text.data.slice(0, i)}/${text.data.slice(i)}`)
        top = r.top
      }
      return out
    }),
  )

/** The receipt labels that take more than one line. */
const wrappedLabels = (page: Page) =>
  page.locator('[data-testid="win-card"] .rcpt dt').evaluateAll((els) =>
    els.flatMap((el) => {
      const range = document.createRange()
      range.selectNodeContents(el)
      const tops = new Set([...range.getClientRects()].map((r) => Math.round(r.top)))
      return tops.size > 1 ? [el.textContent ?? ''] : []
    }),
  )

test('a win card with 15 people and long names opens at the top, keeps names whole and fits or scrolls inside', async ({ page, context }) => {
  test.slow()
  await serveFamily(context)
  await context.route(/\/family\/family\.json/, (route) => route.fulfill({ json: BIG_FAMILY }))
  await page.goto('/?layout=easy2&seed=7&lang=vi')
  await playPairs(page, 4, s)
  await matchHinted(page, s)
  await expect(card(page)).toHaveAttribute('data-phase', 'open', { timeout: 6000 })
  await card(page).tap()
  // Everyone has been met in this game: the win card lists all 15.
  await page.evaluate((ids) => {
    const saved = JSON.parse(localStorage.getItem('mahjong.cards.v1') ?? '{}')
    saved.cards.met = ids
    localStorage.setItem('mahjong.cards.v1', JSON.stringify(saved))
  }, BIG_FAMILY.people.map((p) => p.id))
  await page.reload()
  await playToWinClosingCards(page)
  await expect(page.getByTestId('win-met').locator('li')).toHaveCount(15)
  const done = page.locator('.done')
  expect(await done.evaluate((el) => el.scrollTop)).toBe(0)
  for (const size of SIZES) {
    await page.setViewportSize(size)
    await done.evaluate((el) => el.scrollTo(0, 0))
    const box = await page.getByTestId('win-card').boundingBox()
    const area = await done.boundingBox()
    const bar = await status(page).boundingBox()
    expect(box && area && bar, `${size.width}×${size.height}`).toBeTruthy()
    if (!box || !area || !bar) continue
    expect(box.y, `card under the status bar at ${size.width}×${size.height}`).toBeGreaterThanOrEqual(bar.y + bar.height - 1)
    expect(box.y).toBeGreaterThanOrEqual(area.y)
    const fitsOrScrolls = await done.evaluate((el) => el.scrollHeight <= el.clientHeight + 1 || getComputedStyle(el).overflowY === 'auto')
    expect(fitsOrScrolls).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(true)
    expect(await midWordBreaks(page, '[data-testid="win-met"] .mname'), `${size.width}×${size.height}`).toEqual([])
    expect(await wrappedLabels(page), `${size.width}×${size.height}`).toEqual([])
  }
})
