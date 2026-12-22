import { expect, test, type Page } from '@playwright/test'
import oldSaves from './fixtures/old-saves.json' with { type: 'json' }
import { LANGS, STRINGS, playHintedPair, playToWin, sheet, sheetButton, tileById, tilesLeft, tool } from './helpers.ts'

// The save tests don't need the service worker; blocking it keeps routes and navigations plain.
test.use({ serviceWorkers: 'block' })

const s = STRINGS.en
const GAME_KEY = 'mahjong.game.v1'
const SETTINGS_KEY = 'mahjong.settings.v1'

/** Every tile on the board as id:name, in board order. */
const board = (page: Page) =>
  page.locator('.tile').evaluateAll((els) => els.map((el) => `${el.getAttribute('data-id')}:${el.getAttribute('aria-label')}`))
/** A blank page on the app's origin, so localStorage can be changed while the app is not open to save over it. */
async function leaveApp(page: Page) {
  await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>blank</title>' }))
  await page.goto('/blank')
}
const settled = (page: Page) => expect(page.locator('.tile.going')).toHaveCount(0)

/** Errors on the console or uncaught in the page, collected from the start. */
function watchErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  return errors
}

test('a game in progress comes back after a reload: same board, counters, undo works, no selection', async ({ page }) => {
  await page.goto('/?layout=easy2&seed=7')
  await playHintedPair(page)
  await playHintedPair(page)
  await playHintedPair(page)
  await settled(page)
  const before = await board(page)
  const id = before[0]?.split(':')[0] ?? ''
  await tileById(page, id).tap()
  await page.goto('/')
  await expect(page.locator('.tile')).toHaveCount(30)
  expect(await board(page)).toEqual(before)
  expect(await tilesLeft(page)).toBe(30)
  await expect(page.locator('.tile.sel')).toHaveCount(0)
  await expect(page.locator('.tile.hint')).toHaveCount(0)
  await expect(sheet(page)).toHaveCount(0)
  await tool(page, s.undo).tap()
  await expect.poll(() => tilesLeft(page)).toBe(32)
  const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), GAME_KEY)
  expect(saved).toMatchObject({ v: 1, game: { layout: 'easy2', hintsUsed: 3, undosUsed: 1, selected: null, hint: [] } })
})

test('settings are kept after a reload: Vietnamese, table colour, timer', async ({ page }) => {
  await page.goto('/')
  await tool(page, s.menu).tap()
  await sheetButton(page, s.settings).tap()
  await sheet(page).getByRole('button', { name: 'Tiếng Việt' }).tap()
  await sheet(page).getByRole('button', { name: STRINGS.vi.blue, exact: true }).tap()
  await sheet(page).getByRole('switch', { name: new RegExp(`^${STRINGS.vi.timer}`) }).tap()
  await sheetButton(page, STRINGS.vi.done).tap()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi')
  await expect(page.getByTestId('app-root')).toHaveAttribute('data-table', 'blue')
  await expect(page.getByTestId('timer')).toBeVisible()
  await expect(tool(page, STRINGS.vi.hint)).toBeVisible()
})

test('the play time comes back after a reload, without the time the game was closed', async ({ page }) => {
  await page.clock.install()
  await page.goto('/?layout=easy2&seed=7')
  await tool(page, s.menu).tap()
  await sheetButton(page, s.settings).tap()
  await sheet(page).getByRole('switch', { name: new RegExp(`^${s.timer}`) }).tap()
  await sheetButton(page, s.done).tap()
  await page.clock.runFor(65_000)
  await expect(page.getByTestId('timer')).toHaveText(/^1:0\d$/)
  await playHintedPair(page)
  await leaveApp(page)
  await page.clock.runFor(10 * 60_000)
  await page.goto('/')
  // The clock also runs in real time, so a loaded machine adds seconds; the 10 closed minutes would show 11:xx.
  await expect(page.getByTestId('timer')).toHaveText(/^1:[0-4]\d$/)
})

test('a test address does not replace the saved game unless a move is made', async ({ page }) => {
  await page.goto('/?layout=easy2&seed=7')
  await playHintedPair(page)
  await settled(page)
  const saved = await board(page)
  await page.goto('/?layout=medium2&seed=3')
  await expect(page.locator('.tile')).toHaveCount(72)
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('pagehide'))
  })
  await page.goto('/')
  expect(await board(page)).toEqual(saved)
  await page.goto('/?layout=medium2&seed=3')
  await playHintedPair(page)
  await page.goto('/')
  await expect(page.locator('.tile')).toHaveCount(70)
})

test('the game is saved when the page is hidden', async ({ page }) => {
  await page.clock.install()
  await page.goto('/')
  await expect(page.locator('.tile')).toHaveCount(36)
  await page.clock.runFor(3_000)
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), GAME_KEY)
  expect(saved?.v).toBe(1)
  expect(saved?.elapsedMs).toBeGreaterThanOrEqual(3_000)
})

test('an idle second tab does not overwrite the progress made in another tab', async ({ context }) => {
  const a = await context.newPage()
  await a.goto('/?layout=easy2&seed=7')
  await playHintedPair(a)
  await settled(a)
  await a.goto('/')
  await expect(a.locator('.tile')).toHaveCount(34)
  const b = await context.newPage()
  await b.goto('/')
  await expect(b.locator('.tile')).toHaveCount(34)
  await playHintedPair(b)
  await playHintedPair(b)
  await settled(b)
  const progress = await board(b)
  await a.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('pagehide'))
  })
  await a.close({ runBeforeUnload: true })
  const live = await b.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null')?.game.tiles.filter((t: { gone: boolean }) => !t.gone).length, GAME_KEY)
  expect(live).toBe(30)
  await b.reload()
  await expect(b.locator('.tile')).toHaveCount(30)
  expect(await board(b)).toEqual(progress)
})

test('a window that made a move and then sat idle does not overwrite the moves made since in another', async ({ context }) => {
  const a = await context.newPage()
  await a.goto('/?layout=easy2&seed=7')
  await playHintedPair(a)
  await settled(a)
  const b = await context.newPage()
  await b.goto('/')
  await expect(b.locator('.tile')).toHaveCount(34)
  await playHintedPair(b)
  await playHintedPair(b)
  await settled(b)
  const progress = await board(b)
  await a.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('pagehide'))
  })
  await a.close({ runBeforeUnload: true })
  const live = await b.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null')?.game.tiles.filter((t: { gone: boolean }) => !t.gone).length, GAME_KEY)
  expect(live).toBe(30)
  await b.reload()
  await expect(b.locator('.tile')).toHaveCount(30)
  expect(await board(b)).toEqual(progress)
})

test('corrupt or unknown saves start a fresh game with default settings and no console error', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/?layout=easy2&seed=7')
  await playHintedPair(page)
  const good = await page.evaluate((k) => localStorage.getItem(k) ?? '', GAME_KEY)
  for (const [game, settings] of [
    ['{not json', '{"v":1,"settings":'],
    [good.replace('"v":1', '"v":2'), JSON.stringify({ v: 2, settings: { language: 'vi', table: 'blue' } })],
    [good.replace('"layout":"easy2"', '"layout":"hard2"'), JSON.stringify({ v: 1, settings: 'vi' })],
  ]) {
    await leaveApp(page)
    await page.evaluate(([gk, g, sk, st]) => {
      localStorage.setItem(gk ?? '', g ?? '')
      localStorage.setItem(sk ?? '', st ?? '')
    }, [GAME_KEY, game, SETTINGS_KEY, settings])
    await page.goto('/')
    await expect(page.locator('.tile')).toHaveCount(36)
    expect(await tilesLeft(page)).toBe(36)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.getByTestId('app-root')).toHaveAttribute('data-table', 'green')
    await expect(tool(page, s.undo)).toBeDisabled()
  }
  expect(errors).toEqual([])
})

for (const [name, tiles] of [['easy-midgame', 36], ['easy-won', 36], ['medium-midgame', 72], ['turtle-midgame', 144]] as const) {
  test(`a game saved before the boards changed (${name}) starts a new game of the same difficulty, settings kept`, async ({ page }) => {
    const errors = watchErrors(page)
    await leaveApp(page)
    await page.evaluate(([gk, g, sk, st]) => {
      localStorage.setItem(gk ?? '', g ?? '')
      localStorage.setItem(sk ?? '', st ?? '')
    }, [GAME_KEY, JSON.stringify(oldSaves[name]), SETTINGS_KEY, JSON.stringify({ v: 1, settings: { language: 'vi', table: 'blue', bigNumbers: true } })])
    await page.goto('/')
    await expect(page.locator('.tile')).toHaveCount(tiles)
    expect(await tilesLeft(page)).toBe(tiles)
    await expect(sheet(page)).toHaveCount(0)
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi')
    await expect(page.getByTestId('app-root')).toHaveAttribute('data-table', 'blue')
    await expect(tool(page, STRINGS.vi.undo)).toBeDisabled()
    // The new game replaces the old save and comes back.
    await playHintedPair(page, STRINGS.vi.hint)
    await settled(page)
    const now = await board(page)
    await page.reload()
    await expect(page.locator('.tile')).toHaveCount(tiles - 2)
    expect(await board(page)).toEqual(now)
    expect(errors).toEqual([])
  })
}

test('a won game shows the win card again after a reload; Play again deals the same layout', async ({ page }) => {
  test.setTimeout(90_000)
  await page.goto('/?layout=easy2&seed=7')
  await playToWin(page)
  await page.goto('/')
  await expect(page.getByTestId('win-card')).toBeVisible()
  await expect(page.getByTestId('win-card')).toContainText(s.easy)
  await page.getByTestId('win-card').getByRole('button', { name: s.playAgain }).tap()
  await expect(page.locator('.tile')).toHaveCount(36)
  await page.goto('/')
  await expect(page.locator('.tile')).toHaveCount(36)
  await expect(page.getByTestId('win-card')).toHaveCount(0)
})

for (const lang of LANGS) {
  test(`the Menu says the game is saved, in ${lang}`, async ({ page }) => {
    await page.goto(`/?lang=${lang}`)
    await tool(page, STRINGS[lang].menu).tap()
    await expect(sheet(page)).toContainText(STRINGS[lang].saved)
  })
}
