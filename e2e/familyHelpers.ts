import { expect, type BrowserContext, type Page } from '@playwright/test'
import { hintPair, playHintedPair, sheetButton, tileById, tilesLeft, type Lang, type Strings } from './helpers.ts'

/** The fixture family (e2e/fixtures/family), with each person's line in both languages. Tú's photo is missing. */
export const PEOPLE: Readonly<Record<string, { readonly id: string; readonly en: string; readonly vi: string }>> = {
  Minh: { id: 'minh', en: 'Your son', vi: 'Con trai' },
  Lan: { id: 'lan', en: 'Your daughter', vi: 'Con gái' },
  Bảo: { id: 'bao', en: "Your grandson, Minh's son", vi: 'Cháu nội, con của Minh' },
  An: { id: 'an', en: "Your granddaughter, Lan's daughter", vi: 'Cháu ngoại, con của Lan' },
  Hoa: { id: 'hoa', en: "Your daughter-in-law (Minh's wife)", vi: 'Con dâu (vợ của Minh)' },
  'Cô Ba': { id: 'co-ba', en: 'Your niece', vi: 'Cháu gái' },
  Tú: { id: 'tu', en: "Your granddaughter, Minh's daughter", vi: 'Cháu nội, con của Minh' },
}
export const NAMES = Object.keys(PEOPLE)

const FIXTURE = 'e2e/fixtures/family/'

/** The family-on build (FAMILY_PATH=family/, playwright.config.ts): family specs run against it. */
export const FAMILY_URL = 'http://127.0.0.1:4174'

/**
 * Serves the fixture family from disk at the game's family/ folder (page and service worker requests
 * alike); 404 for a missing file. Returns the file names served from the network, in order.
 */
export async function serveFamily(context: BrowserContext): Promise<string[]> {
  const served: string[] = []
  await context.route(/\/family\/[^/?]+/, async (route) => {
    const file = decodeURIComponent(new URL(route.request().url()).pathname.split('/').pop() ?? '')
    served.push(file)
    try {
      await route.fulfill({ path: `${FIXTURE}${file}` })
    } catch {
      await route.fulfill({ status: 404, body: '' })
    }
  })
  return served
}

/** Makes the next card go to `name`: everyone else has been shown this round. */
export async function nextCardIs(page: Page, name: string) {
  const shown = NAMES.filter((n) => n !== name).flatMap((n) => PEOPLE[n]?.id ?? [])
  await page.addInitScript((ids) => {
    if (!sessionStorage.getItem('rotation-set')) {
      sessionStorage.setItem('rotation-set', '1')
      localStorage.setItem('mahjong.cards.v1', JSON.stringify({ v: 1, cards: { rotation: { shown: ids }, game: '', met: [] } }))
    }
  }, shown)
}

export const card = (page: Page) => page.getByTestId('family-card')

/** Plays hinted pairs until `count` pairs are matched in all (no card may show before the last of them). */
export async function playPairs(page: Page, count: number, s: Strings) {
  for (let i = 0; i < count; i++) await playHintedPair(page, s.hint)
}

/** Matches the next hinted pair and returns where a tile of it was (to tap there later). */
export async function matchHinted(page: Page, s: Strings) {
  const [a, b] = await hintPair(page, s.hint)
  const box = await tileById(page, a).boundingBox()
  await tileById(page, a).tap()
  await tileById(page, b).tap()
  return box
}

/** The card's name and line, after checking it is a fixture person with the right line for `lang`. */
export async function expectCardOf(page: Page, lang: Lang): Promise<string> {
  const name = await card(page).locator('.fname').innerText()
  const person = PEOPLE[name]
  expect(person, `a fixture name, got ${name}`).toBeDefined()
  await expect(card(page)).toHaveAccessibleName(`${name}, ${person?.[lang]}`)
  return name
}

/**
 * Plays to the win card. After each match, checks a card shows exactly on every 5th match and the last
 * pair, and closes it with a tap once it is open; returns the names shown.
 */
export async function playToWinWithCards(page: Page, s: Strings, lang: Lang): Promise<string[]> {
  const shown: string[] = []
  const total = await tilesLeft(page)
  for (let turn = 0; turn < 60 && (await tilesLeft(page)) > 0; turn++) {
    await expect(page.locator('.tile.going')).toHaveCount(0)
    if (await page.getByTestId('sheet-stuck').isVisible()) {
      await sheetButton(page, s.shuffle).tap()
      continue
    }
    await matchHinted(page, s)
    const left = await tilesLeft(page)
    const matched = (total - left) / 2
    if (matched % 5 !== 0 && left > 0) {
      await expect(card(page), `no card on match ${matched}`).toHaveCount(0)
      continue
    }
    await expect(card(page), `a card on match ${matched}`).toBeVisible()
    await expect(card(page)).toHaveAttribute('data-phase', 'open', { timeout: 6000 })
    shown.push(await expectCardOf(page, lang))
    await card(page).tap()
    await expect(card(page)).toHaveCount(0)
  }
  await expect(page.getByTestId('win-card')).toBeVisible()
  return shown
}
