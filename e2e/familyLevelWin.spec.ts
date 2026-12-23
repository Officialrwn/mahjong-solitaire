import { expect, test, type Page } from '@playwright/test'
import { gameKey } from '../src/core/cards.ts'
import { levelGame } from '../src/core/levels.ts'
import { nearlyWon, openSave, wonUpTo } from './levelHelpers.ts'
import { LANGS, STRINGS, tileById } from './helpers.ts'
import { FAMILY_URL, card, serveFamily } from './familyHelpers.ts'

test.use({ baseURL: FAMILY_URL, serviceWorkers: 'block' })

const NAMES = [
  'Nguyễn Thị Phương Thảo', 'Phương', 'Trần Văn Bảo Long', 'Minh', 'Lan', 'Hoa', 'Cô Ba', 'Bảo', 'An', 'Tú',
  'Phạm Thị Ngọc Hương', 'Khánh', 'Thương', 'Đức Anh', 'Nguyệt',
]
const PHOTOS = ['minh.png', 'lan.png', 'hoa.png', 'coba.png', 'bao.png', 'an.png']
const SIZES = [[393, 659], [393, 852], [375, 553], [734, 340]] as const

/** Wins level 8 with this many people met in it. */
async function winWith(page: Page, count: number, lang: 'en' | 'vi') {
  const people = NAMES.slice(0, count).map((name, i) => ({ id: `p${i}`, name, relation: 'other', ...(PHOTOS[i] ? { photo: PHOTOS[i] } : {}) }))
  await page.context().route(/\/family\/family\.json/, (route) => route.fulfill({ json: { version: 1, people } }))
  const { text, pairs } = nearlyWon(8, 1, { hintsUsed: 5 })
  const { layout, initialFaces } = levelGame(8)
  const cards = { rotation: { shown: [] }, game: gameKey(layout, initialFaces), met: people.map((p) => p.id), lastCard: 0 }
  await page.addInitScript((v) => localStorage.setItem('mahjong.cards.v1', v), JSON.stringify({ v: 1, cards }))
  await openSave(page, { game: text, levels: wonUpTo(7) }, lang)
  await page.waitForLoadState('networkidle')
  for (const id of pairs[0] ?? []) await tileById(page, id).tap()
  await expect(card(page)).toHaveAttribute('data-phase', 'open', { timeout: 6000 })
  await card(page).tap()
  await expect(page.getByTestId('win-met').locator('li')).toHaveCount(count)
  // The tap that closed the family card is over.
  await expect(page.locator('.tapshield')).toBeHidden()
}

for (const lang of LANGS) {
  for (const count of [4, 8, 15]) {
    test(`Next level is in view on the win card with ${count} people, and all of the card can be read, in ${lang}`, async ({ page, context }) => {
      await serveFamily(context)
      await winWith(page, count, lang)
      for (const [width, height] of SIZES) {
        await page.setViewportSize({ width, height })
        await page.evaluate(() => document.fonts.ready)
        const at = `${width}×${height}`
        for (const name of [STRINGS[lang].nextLevel, STRINGS[lang].map]) expect(await inView(page, name), `${name} at ${at}`).toBe(true)
        expect(await page.locator('.done').evaluate((el) => el.scrollHeight - el.clientHeight), `only the card scrolls at ${at}`).toBe(0)
        // Scrolled to its end, the last line of the result stands clear above the buttons.
        const clear = await page.getByTestId('win-card').evaluate((el) => {
          const body = el.querySelector('.cardbody')
          const [last, row] = [el.querySelector('.next'), el.querySelector('.btnrow')]
          if (!body || !last || !row) return false
          body.scrollTo(0, body.scrollHeight)
          const ok = last.getBoundingClientRect().bottom <= row.getBoundingClientRect().top
          const sideways = body.scrollWidth > body.clientWidth
          body.scrollTo(0, 0)
          return ok && !sideways && el.getBoundingClientRect().bottom <= innerHeight
        })
        expect(clear, at).toBe(true)
      }
    })
  }
}

/** The whole button can be seen and tapped, without scrolling. */
const inView = (page: Page, name: string) =>
  page
    .getByTestId('win-card')
    .getByRole('button', { name, exact: true })
    .evaluate((el) => {
      const r = el.getBoundingClientRect()
      return [r.top + 1, r.bottom - 1].every((y) => document.elementFromPoint(r.left + r.width / 2, y)?.closest('button') === el)
    })
