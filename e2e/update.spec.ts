import { expect, test as base, type Page } from '@playwright/test'
import { nearlyWon, node, openSave, tapPair, wonUpTo } from './levelHelpers.ts'
import { LANGS, STRINGS, hintPair, playHintedPair, sheet, sheetButton, status, tileById, tool } from './helpers.ts'
import { startServer, type Release, type UpdateServer } from './updateServer.mjs'

const s = STRINGS.en
const test = base.extend<{ server: UpdateServer }>({
  // eslint-disable-next-line no-empty-pattern -- Playwright wants a pattern here
  server: async ({}, provide) => {
    const server = await startServer('a')
    await provide(server)
    await server.close()
  },
  baseURL: async ({ server }, provide) => provide(server.url),
})

const bar = (page: Page) => page.getByTestId('update-bar')
const faces = (page: Page) => page.locator('.tile').evaluateAll((els) => els.map((el) => `${el.getAttribute('data-id')}:${el.getAttribute('aria-label')}`))
const expectRelease = (page: Page, release: Release) => expect(page.locator('meta[name="release"]')).toHaveAttribute('content', release)

/** Counts how often the page loads, and collects its errors. */
async function watch(page: Page) {
  const seen = { loads: 0, errors: [] as string[] }
  page.on('load', () => seen.loads++)
  page.on('pageerror', (e) => seen.errors.push(e.message))
  return seen
}

/** Waits until the service worker is in charge and this page listens for new versions. */
const ready = (page: Page) => page.waitForFunction(async () => navigator.serviceWorker.controller !== null && (await caches.has('mahjong-notice')))

/** The page goes to the background or comes back, as when switching apps. */
const setHidden = (page: Page, hidden: boolean) =>
  page.evaluate((h) => {
    Object.defineProperty(document, 'hidden', { value: h, configurable: true })
    Object.defineProperty(document, 'visibilityState', { value: h ? 'hidden' : 'visible', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  }, hidden)

/** Level 1 with a pair played, on release a. */
async function startGame(page: Page) {
  await page.goto('/')
  await tool(page, 'Play level 1').tap()
  await playHintedPair(page)
  await ready(page)
}

/** Deploys a release and comes back to the front, which looks for it, after a key: an untouched launch restarts without the notice. */
async function deploy(page: Page, server: UpdateServer, release: Release) {
  await page.keyboard.press('Shift')
  server.deploy(release)
  await setHidden(page, true)
  await setHidden(page, false)
}

for (const lang of LANGS) {
  const text = STRINGS[lang]
  test(`the notice covers nothing, and Restart now goes on in the same game, in ${lang}`, async ({ page, server }) => {
    const seen = await watch(page)
    await openSave(page, { game: nearlyWon(12, 40).text, levels: wonUpTo(11), settings: { timer: true } }, lang)
    await ready(page)
    const before = await faces(page)
    await deploy(page, server, 'b')
    await expect(bar(page)).toBeVisible()
    await expect(bar(page).locator('p')).toHaveText(new RegExp(`^${text.newVersion_other.replace('{{count}}', '(60|5\\d)')}$`))
    await expect(page.getByTestId('update-news')).toHaveText(text.newVersion_other.replace('{{count}}', '60'))
    expect(await overlaps(page)).toEqual([])
    const loads = seen.loads
    await tool(page, text.restartNow).tap()
    await expectRelease(page, 'b')
    await expect(bar(page)).toHaveCount(0)
    expect(await faces(page)).toEqual(before)
    // It was 1:01; the seconds played since are kept too, though no move was made.
    await expect(page.getByTestId('timer')).toHaveText(/^1:(0[1-9]|[1-3]\d)$/)
    await page.waitForTimeout(1500)
    await expect(bar(page)).toHaveCount(0)
    expect(seen.loads).toBe(loads + 1)
    expect(seen.errors).toEqual([])
  })
}

test('the countdown restarts at zero; it stands still while the page is hidden or a sheet is open', async ({ page, server }) => {
  await page.clock.install()
  await startGame(page)
  await deploy(page, server, 'b')
  await expect(bar(page)).toBeVisible()
  const news = await page.getByTestId('update-news').innerText()
  const left = async () => Number(/\d+/.exec(await bar(page).locator('p').innerText())?.[0])
  await page.clock.runFor(20_000)
  const after20 = await left()
  expect(after20).toBeLessThanOrEqual(40)
  expect(await page.getByTestId('update-news').innerText()).toBe(news)
  await setHidden(page, true)
  await page.clock.runFor(5 * 60_000)
  expect(await left()).toBeGreaterThanOrEqual(after20 - 3)
  await setHidden(page, false)
  await expect(bar(page)).toBeVisible()
  await tool(page, s.menu).tap()
  const open = await left()
  await page.clock.runFor(2 * 60_000)
  expect(await left()).toBe(open)
  await page.keyboard.press('Escape')
  await expect(sheet(page)).toHaveCount(0)
  await expectRelease(page, 'a')
  const before = await faces(page)
  await page.clock.runFor(open * 1000 + 1000)
  await expectRelease(page, 'b')
  expect(await faces(page)).toEqual(before)
  await expect(tool(page, s.undo)).toBeEnabled()
})

test('at zero it waits for the card of a match', async ({ page, server }) => {
  await page.clock.install()
  await startGame(page)
  await deploy(page, server, 'b')
  await expect(bar(page)).toBeVisible()
  const [a, b] = await hintPair(page)
  await tileById(page, a).tap()
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000)
  await tileById(page, b).tap()
  await expect(page.getByTestId('tile-card')).toBeAttached()
  // The pair's fade waits for the paused clock; the countdown gets to zero in jumps that skip it.
  await page.evaluate(() => document.querySelector('.update .tbtn')?.dispatchEvent(new MouseEvent('click', { bubbles: true })))
  await page.clock.runFor(200)
  await expectRelease(page, 'a')
  await page.clock.resume()
  await expectRelease(page, 'b')
  await expect(page.locator('.tile')).toHaveCount(140)
})

test('Later: the new version starts when the won board is left, on the next level', async ({ page, server }) => {
  const { text, pairs } = nearlyWon(1, 2)
  await openSave(page, { game: text })
  await ready(page)
  await deploy(page, server, 'b')
  await tool(page, s.later).tap()
  await expect(bar(page)).toHaveCount(0)
  await expect(page.getByTestId('update-news')).toHaveText('')
  await expect(tool(page, s.menu)).toBeFocused()
  await tapPair(page, pairs[0])
  await tapPair(page, pairs[1])
  await expect(page.getByTestId('win-card')).toBeVisible()
  await page.waitForTimeout(1000)
  await expectRelease(page, 'a')
  await page.getByTestId('win-card').getByRole('button', { name: s.nextLevel }).tap()
  await expectRelease(page, 'b')
  await expect(status(page)).toContainText('Level 2')
  await expect(page.locator('.tile')).toHaveCount(144)
})

test('Later, then a new launch: the new version starts without the notice', async ({ page, server }) => {
  await startGame(page)
  const before = await faces(page)
  await deploy(page, server, 'b')
  await tool(page, s.later).tap()
  const seen = await watch(page)
  await page.reload()
  await expectRelease(page, 'b')
  expect(await faces(page)).toEqual(before)
  await expect(bar(page)).toHaveCount(0)
  await page.waitForTimeout(1500)
  expect(seen.loads).toBeLessThanOrEqual(2)
})

test('a second new version during the countdown: one bar, one restart, the newest version', async ({ page, server }) => {
  await startGame(page)
  const seen = await watch(page)
  await deploy(page, server, 'b')
  await expect(bar(page)).toBeVisible()
  await deploy(page, server, 'c')
  await page.waitForTimeout(1500)
  await expect(bar(page)).toHaveCount(1)
  await tool(page, s.restartNow).tap()
  await expectRelease(page, 'c')
  await page.waitForTimeout(1000)
  await expect(bar(page)).toHaveCount(0)
  expect(seen.loads).toBe(1)
})

test('two windows: one restarts, the other keeps its bar and restarts once itself', async ({ page, server, context }) => {
  await startGame(page)
  const other = await context.newPage()
  await other.goto('/')
  await ready(other)
  await tool(other, s.menu).tap()
  await sheetButton(other, s.map).tap()
  const seen = await watch(other)
  await deploy(page, server, 'b')
  await expect(bar(page)).toBeVisible()
  await expect(bar(other)).toBeVisible()
  await tool(page, s.restartNow).tap()
  await expectRelease(page, 'b')
  await expect(bar(other)).toBeVisible()
  await expectRelease(other, 'a')
  await other.bringToFront()
  await tool(other, s.restartNow).tap()
  await expectRelease(other, 'b')
  // The map was on screen, so it is again, with the game still in progress.
  await expect(node(other, 1)).toBeVisible()
  await other.waitForTimeout(1000)
  await expect(bar(other)).toHaveCount(0)
  expect(seen.loads).toBe(1)
})

test('a version that never takes over: the bar goes, the game goes on, no reload', async ({ page, server }) => {
  await startGame(page)
  const seen = await watch(page)
  await deploy(page, server, 'deaf')
  await tool(page, s.restartNow).tap()
  await expect(bar(page)).toHaveCount(0, { timeout: 8000 })
  await playHintedPair(page)
  await expect(page.locator('.tile')).toHaveCount(140)
  // Also at the next launch, where it is tried again without the notice.
  await page.reload()
  await page.waitForTimeout(6500)
  await expect(page.locator('.tile')).toHaveCount(140)
  await playHintedPair(page)
  expect(seen.loads).toBe(1)
  expect(seen.errors).toEqual([])
})

test('it looks every 5 minutes, and a server that is gone disturbs nothing', async ({ page, server }) => {
  await page.clock.install()
  const seen = await watch(page)
  await startGame(page)
  await page.context().setOffline(true)
  await deploy(page, server, 'b')
  await page.clock.runFor(5 * 60_000)
  await expect(bar(page)).toHaveCount(0)
  await page.context().setOffline(false)
  await page.clock.runFor(5 * 60_000)
  await expect(bar(page)).toBeVisible()
  await server.close()
  await page.clock.runFor(5 * 60_000 + 1000)
  expect(seen.errors).toEqual([])
})

test('without a service worker the game plays as usual', async ({ browser, server }) => {
  const context = await browser.newContext({ baseURL: server.url, serviceWorkers: 'block', hasTouch: true })
  await context.addInitScript(() => Reflect.deleteProperty(Navigator.prototype, 'serviceWorker'))
  const page = await context.newPage()
  const seen = await watch(page)
  await page.goto('/')
  await tool(page, 'Play level 1').tap()
  await playHintedPair(page)
  expect(seen.errors).toEqual([])
  await context.close()
})

test('from the release before the notice: the phone ends up on the new version with its game', async ({ page, server }) => {
  server.deploy('old')
  await page.goto('/?layout=medium2&seed=7')
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  const [a, b] = await hintPair(page)
  await tileById(page, a).tap()
  await tileById(page, b).tap()
  await expect(page.locator('.tile')).toHaveCount(70)
  const before = await faces(page)
  await page.goto('/')
  await expect(page.locator('.tile')).toHaveCount(70)
  await expect(page.locator('meta[name="release"]')).toHaveCount(0)
  server.deploy('a')
  const seen = await watch(page)
  // The next launch still comes from the old cache; it hears of the new version and reloads, as that release does.
  await page.reload()
  await expectRelease(page, 'a')
  expect(await faces(page)).toEqual(before)
  await page.waitForTimeout(1500)
  expect(seen.loads).toBeLessThanOrEqual(2)
  await playHintedPair(page)
  // From here on new versions wait for the notice.
  await ready(page)
  await deploy(page, server, 'b')
  await expect(bar(page)).toBeVisible()
  await expectRelease(page, 'a')
})

/** Tiles and buttons under the bar, and anything of it that is cut off, as text. */
const overlaps = (page: Page) =>
  page.evaluate(() => {
    const out: string[] = []
    const box = document.querySelector('.update')?.getBoundingClientRect()
    if (!box) return ['no bar']
    for (const el of document.querySelectorAll('.tile, .status, .tools .tbtn')) {
      const r = el.getBoundingClientRect()
      if (r.top < box.bottom - 0.01 && r.bottom > box.top && r.left < box.right - 0.01 && r.right > box.left) out.push(`over ${el.textContent}`)
      if (r.bottom > innerHeight || r.right > innerWidth) out.push(`off the screen: ${el.textContent}`)
    }
    for (const el of document.querySelectorAll('.update > *')) {
      const r = el.getBoundingClientRect()
      if (r.left < box.left || r.right > box.right || r.bottom > box.bottom) out.push(`cut off: ${el.textContent}`)
      if (el.matches('button') && r.height < 44) out.push(`small: ${el.textContent}`)
    }
    return out
  })
