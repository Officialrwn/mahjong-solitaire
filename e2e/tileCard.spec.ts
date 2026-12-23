import { expect, test, type Page } from '@playwright/test'
import { STRINGS, hintPair, sheetButton, skipTileCard, tileById, tilesLeft, tool, type Lang } from './helpers.ts'
import { setHidden } from './updateHelpers.ts'

const EASY = '/?layout=easy2&seed=7'
const tileCard = (page: Page) => page.getByTestId('tile-card')
const layer = (page: Page) => page.getByTestId('tile-card-layer')

/** Matches the next hinted pair; returns its face name (the first tile's label) and where that tile was. */
async function matchHinted(page: Page, lang: Lang) {
  const [a, b] = await hintPair(page, STRINGS[lang].hint)
  const label = (await tileById(page, a).getAttribute('aria-label')) ?? ''
  const box = await tileById(page, a).boundingBox()
  await tileById(page, a).tap()
  await tileById(page, b).tap()
  return { label, box }
}

/** "Flowers: Plum" (the board's label) is "Plum, Flowers" on the card. */
const cardLabel = (label: string) => {
  const at = label.indexOf(': ')
  return at < 0 ? label : `${label.slice(at + 2)}, ${label.slice(0, at)}`
}

/** The centres of two free tiles that match (suits and winds only, which match by their own name). */
async function freePair(page: Page): Promise<[{ x: number; y: number }, { x: number; y: number }]> {
  const tiles = await page.locator('.tile[data-free="true"]').evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect()
      return { label: el.getAttribute('aria-label') ?? '', x: r.x + r.width / 2, y: r.y + r.height / 2 }
    }),
  )
  for (const [i, t] of tiles.entries()) {
    const other = tiles.slice(i + 1).find((u) => u.label === t.label && !t.label.includes(':'))
    if (other) return [t, other]
  }
  throw new Error('no free pair')
}

/** Whether the card's laid-out box (without its pop or flip transform) lies wholly inside the screen. */
async function fits(page: Page) {
  return tileCard(page).evaluate((el) => {
    if (!(el instanceof HTMLElement) || !el.offsetParent) return false
    const stage = el.offsetParent.getBoundingClientRect()
    const x = stage.left + el.offsetLeft
    const y = stage.top + el.offsetTop
    return x >= 0 && y >= 0 && x + el.offsetWidth <= innerWidth && y + el.offsetHeight <= innerHeight
  })
}

/** Records each tile card's phases with the time since it showed (ms), what it says, and when it went. */
async function watchCards(page: Page) {
  await page.addInitScript(() => {
    const log: { phase: string; t: number; flies: number; label: string; name: string }[] = []
    Object.assign(window, { cardLog: log })
    let start = 0
    let shown = false
    new MutationObserver(() => {
      const card = document.querySelector('[data-testid="tile-card"]')
      const phase = card?.getAttribute('data-phase') ?? 'gone'
      if (card && !shown) start = performance.now()
      shown = !!card
      const flies = document.querySelectorAll('.fly').length
      const last = log.at(-1)
      if (last && last.phase === phase) last.flies = Math.max(last.flies, flies)
      else {
        const label = card?.getAttribute('aria-label') ?? ''
        const name = card?.querySelector('.tname')?.textContent ?? ''
        log.push({ phase, t: Math.round(performance.now() - start), flies, label, name })
      }
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-phase'] })
  })
}

/** Each phase the card went through, when (ms after it showed), the most flying tiles seen meanwhile, and its label and name. */
async function cardLog(page: Page): Promise<{ phase: string; t: number; flies: number; label: string; name: string }[]> {
  const log: unknown = await page.evaluate(() => Reflect.get(window, 'cardLog'))
  if (!Array.isArray(log)) throw new Error('no card log')
  return log.map((e) => ({ phase: String(e?.phase), t: Number(e?.t), flies: Number(e?.flies), label: String(e?.label), name: String(e?.name) }))
}

test.describe('tile cards (family feature off)', () => {
  for (const lang of ['en', 'vi'] as const) {
    test(`a match flies into the tile's card with its name in ${lang}, gone at about 1.65 s`, async ({ page }) => {
      await watchCards(page)
      await page.goto(`${EASY}&lang=${lang}`)
      const { label } = await matchHinted(page, lang)
      await expect(tileCard(page)).toBeVisible()
      await expect(layer(page)).toHaveCount(0, { timeout: 3000 })
      expect(await tilesLeft(page)).toBe(34)
      const log = await cardLog(page)
      // Read from the log: on a busy machine the card can be gone before the test gets to look at it.
      expect(log.find((e) => e.phase === 'open')).toMatchObject({ label: cardLabel(label), name: cardLabel(label).split(', ')[0] })
      expect(log.map((e) => e.phase)).toEqual(['gone', 'flying', 'open', 'closing', 'gone'])
      const at = (phase: string) => log.findLast((e) => e.phase === phase)?.t ?? -1
      expect(log.find((e) => e.phase === 'flying')?.flies).toBe(2)
      expect(at('open')).toBeGreaterThanOrEqual(1050)
      expect(at('gone')).toBeGreaterThanOrEqual(1600)
      expect(at('gone')).toBeLessThan(2250)
    })
  }

  test('a tap anywhere (here on Hint) skips the card and does nothing else; the next tap plays', async ({ page }) => {
    await page.goto(`${EASY}&lang=en`)
    const hint = await tool(page, 'Hint').boundingBox()
    if (!hint) throw new Error('no Hint box')
    await matchHinted(page, 'en')
    await page.touchscreen.tap(hint.x + hint.width / 2, hint.y + hint.height / 2)
    await expect(layer(page)).toHaveCount(0, { timeout: 400 })
    await expect(page.locator('.tile.sel, .tile.hint')).toHaveCount(0)
    const free = page.locator('.tile[data-free="true"]').first()
    await free.tap()
    await expect(free).toHaveClass(/sel/)
  })

  test('a tap on a tile while the card shows only skips it', async ({ page }) => {
    await page.goto(`${EASY}&lang=en`)
    const [a, b] = await hintPair(page)
    const free = page.locator(`.tile[data-free="true"]:not([data-id="${a}"]):not([data-id="${b}"])`)
    const target = await free.first().boundingBox()
    if (!target) throw new Error('no tile box')
    await tileById(page, a).tap()
    await tileById(page, b).tap()
    await page.touchscreen.tap(target.x + target.width / 2, target.y + target.height / 2)
    await expect(layer(page)).toHaveCount(0, { timeout: 400 })
    await expect(page.locator('.tile.sel')).toHaveCount(0)
    await free.first().tap()
    await expect(page.locator('.tile.sel')).toHaveCount(1)
  })

  test('back-to-back matches: a match while the card fades out ends it at once, no queue', async ({ page }) => {
    await page.goto(`${EASY}&lang=en`)
    await matchHinted(page, 'en')
    await expect(tileCard(page)).toBeVisible()
    const [p, q] = await freePair(page)
    // The card starts to leave at 1.45 s: the board plays again at once.
    await expect(layer(page)).toHaveAttribute('data-leaving', 'true', { timeout: 2500 })
    await expect(page.locator('main')).not.toHaveAttribute('inert')
    await page.touchscreen.tap(p.x, p.y)
    await page.touchscreen.tap(q.x, q.y)
    await expect(layer(page)).toHaveCount(1)
    await expect(tileCard(page)).toHaveAttribute('data-phase', /flying|open/)
    await expect(layer(page)).not.toHaveAttribute('data-leaving')
    expect(await tilesLeft(page)).toBe(32)
    await expect(layer(page)).toHaveCount(0, { timeout: 2500 })
  })

  test('Undo after the card brings the pair back', async ({ page }) => {
    await page.goto(`${EASY}&lang=en`)
    await matchHinted(page, 'en')
    // The card lasts 1.65 s; a busy machine takes longer (the tests above check its timing).
    await expect(layer(page)).toHaveCount(0, { timeout: 5000 })
    await tool(page, 'Undo').tap()
    expect(await tilesLeft(page)).toBe(36)
    await expect(page.getByTestId('tile-card')).toHaveCount(0)
  })

  test('the Family row is hidden in Settings and family.json is never fetched', async ({ page }) => {
    const asked: string[] = []
    page.on('request', (r) => {
      if (r.url().includes('family')) asked.push(r.url())
    })
    const s = STRINGS.en
    await page.goto(`${EASY}&lang=en`)
    await tool(page, s.menu).tap()
    await sheetButton(page, s.settings).tap()
    await expect(page.getByTestId('sheet-settings')).toBeVisible()
    await expect(page.getByRole('button', { name: new RegExp(`^${s.family}`) })).toHaveCount(0)
    await page.reload()
    await expect(page.getByTestId('board')).toBeVisible()
    expect(asked).toEqual([])
    const sw = await page.request.get('/sw.js')
    expect(await sw.text()).not.toMatch(/family/)
  })

  test('reduced motion: no flight, the card fades in and is gone at about 1.2 s', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await watchCards(page)
    await page.goto(`${EASY}&lang=en`)
    await matchHinted(page, 'en')
    await expect(tileCard(page)).toBeVisible()
    await expect(layer(page)).toHaveCount(0, { timeout: 2000 })
    const log = await cardLog(page)
    expect(log.map((e) => e.phase)).toEqual(['gone', 'flying', 'open', 'closing', 'gone'])
    expect(log.map((e) => e.flies)).toEqual([0, 0, 0, 0, 0])
    expect(log.find((e) => e.phase === 'open')?.t).toBeLessThan(500)
    expect(log.findLast((e) => e.phase === 'gone')?.t).toBeGreaterThanOrEqual(1150)
  })

  for (const lang of ['en', 'vi'] as const) {
    test(`Animations in Settings follows the device, then the player, also after a reload, in ${lang}`, async ({ page }) => {
      const s = STRINGS[lang]
      const still = page.locator('.app[data-still]')
      const toggle = page.getByRole('switch', { name: new RegExp(`^${s.anim}`) })
      const openSettings = async () => {
        await tool(page, s.menu).tap()
        await sheetButton(page, s.settings).tap()
      }
      const flew = async () => {
        await matchHinted(page, lang)
        await expect(layer(page)).toHaveCount(0, { timeout: 5000 })
        return Math.max(...(await cardLog(page)).map((e) => e.flies))
      }
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await watchCards(page)
      await page.goto(`${EASY}&lang=${lang}`)
      await expect(still).toHaveCount(1)
      await openSettings()
      await expect(toggle).toHaveAttribute('aria-checked', 'false')
      await toggle.tap()
      await expect(toggle).toHaveAttribute('aria-checked', 'true')
      await expect(still).toHaveCount(0)
      await page.reload()
      expect(await flew()).toBe(2)
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await openSettings()
      await expect(toggle).toHaveAttribute('aria-checked', 'true')
      await toggle.tap()
      await page.reload()
      await expect(still).toHaveCount(1)
      expect(await flew()).toBe(0)
    })
  }

  for (const size of [
    { width: 844, height: 390 },
    { width: 568, height: 320 },
    { width: 320, height: 568 },
  ]) {
    test(`the card fits at ${size.width}×${size.height} in Vietnamese, also after the screen turns`, async ({ page }) => {
      await page.setViewportSize(size)
      await page.goto(`/?layout=medium2&seed=7&lang=vi`)
      // An open card stays while the page is hidden, so it can't close before it is measured.
      await setHidden(page, true)
      await matchHinted(page, 'vi')
      await expect(tileCard(page)).toBeVisible()
      expect(await fits(page)).toBe(true)
      await skipTileCard(page)
      // The screen turns while the next card flies: it fades in at the new size and still fits.
      await page.setViewportSize({ width: size.height, height: size.width })
      await matchHinted(page, 'vi')
      await page.setViewportSize(size)
      await expect(tileCard(page)).toBeVisible()
      await expect.poll(() => fits(page)).toBe(true)
      await setHidden(page, false)
      await expect(layer(page)).toHaveCount(0, { timeout: 2000 })
    })
  }
})
