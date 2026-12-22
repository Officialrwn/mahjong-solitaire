import { expect, test, type Page } from '@playwright/test'
import { LANGS, STRINGS, sheet, sheetButton, tilesLeft, tool, type Strings } from './helpers.ts'
import { NAMES, PEOPLE, card, expectCardOf, matchHinted, nextCardIs, playPairs, FAMILY_URL, playToWinWithCards, serveFamily } from './familyHelpers.ts'

// The family feature is on only in a build with FAMILY_PATH set.
test.use({ baseURL: FAMILY_URL })

const EASY = '/?layout=easy2&seed=7'

/** Whether the card lies wholly inside the screen. */
async function cardFits(page: Page): Promise<boolean> {
  const box = await card(page).boundingBox()
  const size = page.viewportSize()
  return !!box && !!size && box.y >= 0 && box.x >= 0 && box.y + box.height <= size.height && box.x + box.width <= size.width
}

/** Hides or shows the page as the browser does when the player switches apps. */
async function setHidden(page: Page, hidden: boolean) {
  await page.evaluate((h) => {
    Object.defineProperty(document, 'hidden', { value: h, configurable: true })
    Object.defineProperty(document, 'visibilityState', { value: h ? 'hidden' : 'visible', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  }, hidden)
}

async function openFamilySheet(page: Page, s: Strings) {
  await tool(page, s.menu).tap()
  await sheetButton(page, s.settings).tap()
  await sheet(page).getByRole('button', { name: new RegExp(`^${s.family}`) }).tap()
  await expect(page.getByTestId('sheet-family')).toHaveAccessibleName(s.yourFamily)
}

test.describe('family cards', () => {
  let served: string[] = []
  test.beforeEach(async ({ context }) => {
    served = await serveFamily(context)
  })

  test('the 5th match flies into a card that ignores the board, opens, and closes on a tap', async ({ page }) => {
    const s = STRINGS.en
    await nextCardIs(page, 'Minh')
    await page.goto(`${EASY}&lang=en`)
    await playPairs(page, 4, s)
    await expect(card(page)).toHaveCount(0)
    const where = await matchHinted(page, s)
    await expect(card(page)).toHaveAttribute('data-phase', 'flying')
    await expect(page.locator('.fly')).toHaveCount(2)
    // A tap on the board while the card shows does nothing.
    if (!where) throw new Error('no tile box')
    await page.touchscreen.tap(where.x + where.width / 2, where.y + where.height / 2 + 2)
    await expect(card(page)).toHaveAttribute('data-phase', 'open', { timeout: 5000 })
    await expect(page.locator('.fly, .fback')).toHaveCount(0)
    await expectCardOf(page, 'en')
    await expect(card(page).locator('.fpic img')).toHaveJSProperty('complete', true)
    await card(page).tap()
    await expect(card(page)).toHaveCount(0)
    expect(await tilesLeft(page)).toBe(26)
    await expect(page.locator('.tile.sel')).toHaveCount(0)
    await expect(page.getByTestId('toast')).toHaveCount(0)
  })

  test('the open card closes by itself after a short hold', async ({ page }) => {
    await page.goto(`${EASY}&lang=en`)
    await playPairs(page, 4, STRINGS.en)
    await matchHinted(page, STRINGS.en)
    await expect(card(page)).toHaveAttribute('data-phase', 'open', { timeout: 5000 })
    await expect(card(page)).toHaveCount(0, { timeout: 3000 })
  })

  test('turning the phone during the flight or the hold: the card fits the new screen', async ({ page }) => {
    const size = page.viewportSize()
    if (!size) throw new Error('no viewport')
    await page.goto(`${EASY}&lang=en`)
    await playPairs(page, 4, STRINGS.en)
    await matchHinted(page, STRINGS.en)
    await expect(card(page)).toHaveAttribute('data-phase', 'flying')
    await page.setViewportSize({ width: size.height, height: size.width })
    await expect(card(page)).toHaveAttribute('data-phase', 'open', { timeout: 5000 })
    await expect(page.locator('.fly, .spark, .fback')).toHaveCount(0)
    await expect.poll(() => cardFits(page)).toBe(true)
    await page.setViewportSize(size)
    await expect.poll(() => cardFits(page)).toBe(true)
  })

  test('the open card waits while the page is hidden, then closes after its hold', async ({ page }) => {
    await page.goto(`${EASY}&lang=en`)
    await playPairs(page, 4, STRINGS.en)
    await matchHinted(page, STRINGS.en)
    await expect(card(page)).toHaveAttribute('data-phase', 'open', { timeout: 5000 })
    await setHidden(page, true)
    await page.waitForTimeout(2500)
    await expect(card(page)).toHaveAttribute('data-phase', 'open')
    await setHidden(page, false)
    await expect(card(page)).toHaveCount(0, { timeout: 3000 })
  })

  test('a missing photo shows the first letter on the card', async ({ page }) => {
    await nextCardIs(page, 'Tú')
    await page.goto(`${EASY}&lang=vi`)
    await playPairs(page, 4, STRINGS.vi)
    await matchHinted(page, STRINGS.vi)
    await expect(card(page)).toHaveAttribute('data-phase', 'open', { timeout: 5000 })
    expect(await expectCardOf(page, 'vi')).toBe('Tú')
    await expect(card(page).locator('.fpic')).toHaveAttribute('data-photo', 'letter')
    await expect(card(page).locator('.fpic text')).toHaveText('T')
  })

  test('with reduced motion the card only fades in', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(`${EASY}&lang=en`)
    await playPairs(page, 4, STRINGS.en)
    await matchHinted(page, STRINGS.en)
    await expect(card(page)).toBeVisible()
    await expect(page.locator('.fly, .spark, .fback, .tile.flown')).toHaveCount(0)
    await expect(card(page)).toHaveAttribute('data-phase', 'open', { timeout: 1000 })
    await expectCardOf(page, 'en')
  })

  for (const lang of LANGS) {
    const s = STRINGS[lang]

    test(`playing Easy to the end in ${lang}: cards on matches 5, 10, 15 and the last pair, all on the win card`, async ({ page }) => {
      test.slow()
      await page.goto(`${EASY}&lang=${lang}`)
      const shown = await playToWinWithCards(page, s, lang)
      expect(shown).toHaveLength(4)
      expect(new Set(shown).size).toBe(4)
      const met = page.getByTestId('win-met')
      await expect(page.getByTestId('win-card')).toContainText(s.met)
      await expect(met.locator('.mname')).toHaveText(shown)
    })

    test(`Settings, Your family lists everyone read-only in ${lang}`, async ({ page }) => {
      await page.goto(`${EASY}&lang=${lang}`)
      await openFamilySheet(page, s)
      const family = page.getByTestId('sheet-family')
      await expect(family).toContainText(s.setBy)
      const rows = family.locator('.fam')
      await expect(rows).toHaveCount(NAMES.length)
      for (const [i, name] of NAMES.entries()) {
        await expect(rows.nth(i).locator('b')).toHaveText(name)
        await expect(rows.nth(i).locator('small')).toHaveText(PEOPLE[name]?.[lang] ?? '')
      }
      await expect(rows.nth(NAMES.indexOf('Tú')).locator('.av')).toHaveAttribute('data-photo', 'letter')
      await expect(rows.nth(0).locator('.av')).toHaveAttribute('data-photo', 'yes')
      await expect(family.locator('input, textarea, select')).toHaveCount(0)
      await expect(family.getByRole('button')).toHaveText([s.back])
      await sheetButton(page, s.back).tap()
      await expect(page.getByTestId('sheet-settings')).toBeVisible()
    })
  }

  test('a later launch reads family.json once and takes the photos from the cache', async ({ page }) => {
    await page.goto(`${EASY}&lang=en`)
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
    const photos = Object.values(PEOPLE).flatMap((p) => (p.id === 'tu' ? [] : [`family/${p.id === 'co-ba' ? 'coba' : p.id}.png`]))
    const cached = () => page.evaluate(async (urls) => (await Promise.all(urls.map((u) => caches.match(new URL(u, location.href).href)))).every(Boolean), photos)
    await expect.poll(cached, { timeout: 10_000 }).toBe(true)
    served.length = 0
    await page.reload()
    await openFamilySheet(page, STRINGS.en)
    const shown = page.getByTestId('sheet-family').locator('.av img')
    await expect(shown).toHaveCount(photos.length)
    await expect.poll(() => shown.evaluateAll((imgs) => imgs.every((img) => img instanceof HTMLImageElement && img.complete))).toBe(true)
    await page.waitForTimeout(500)
    expect(served.filter((f) => f === 'family.json')).toHaveLength(1)
    // tu.png is missing (404, never cached), so only it may be asked for again.
    expect(served.filter((f) => f.endsWith('.png') && f !== 'tu.png')).toEqual([])
  })

  test('after one visit the cards and photos work offline', async ({ page, context }) => {
    await page.goto(`${EASY}&lang=en`)
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
    const cached = () =>
      page.evaluate(async () => {
        const hits = await Promise.all(['family/family.json', 'family/minh.png', 'family/lan.png'].map((u) => caches.match(new URL(u, location.href).href)))
        return hits.every(Boolean)
      })
    await expect.poll(cached, { timeout: 10_000 }).toBe(true)
    await context.setOffline(true)
    await nextCardIs(page, 'Minh')
    await page.reload()
    await playPairs(page, 4, STRINGS.en)
    await matchHinted(page, STRINGS.en)
    await expect(card(page)).toHaveAttribute('data-phase', 'open', { timeout: 5000 })
    expect(await expectCardOf(page, 'en')).toBe('Minh')
    await expect(card(page).locator('.fpic')).toHaveAttribute('data-photo', 'yes')
    expect(await card(page).locator('.fpic img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  })
})

test.describe('without a family folder', () => {
  for (const lang of LANGS) {
    const s = STRINGS[lang]
    test(`no cards, and Your family says none is set up, in ${lang}`, async ({ page }) => {
      await page.goto(`${EASY}&lang=${lang}`)
      await playPairs(page, 5, s)
      await expect(card(page)).toHaveCount(0)
      await openFamilySheet(page, s)
      await expect(page.getByTestId('no-family')).toHaveText(s.noFamily)
      await expect(page.getByTestId('sheet-family').locator('.fam')).toHaveCount(0)
    })
  }
})
