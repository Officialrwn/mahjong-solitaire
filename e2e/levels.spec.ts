import { expect, test, type Page } from '@playwright/test'
import { GAME_KEY, LEVELS_KEY, nearlyWon, node, openSave, savedStars, tapPair, wonUpTo } from './levelHelpers.ts'
import { STRINGS, playHintedPair, sheet, sheetButton, status, tileById, tilesLeft, tool } from './helpers.ts'

test.use({ serviceWorkers: 'block' })

const s = STRINGS.en
const map = (page: Page) => page.getByTestId('map')
const card = (page: Page) => page.getByTestId('win-card')
const play = (page: Page, n: number) => tool(page, `Play level ${n}`)
const faces = (page: Page) => page.locator('.tile').evaluateAll((els) => els.map((el) => `${el.getAttribute('data-id')}:${el.getAttribute('aria-label')}`))

test('a first visit opens the map at level 1; Play level 1 deals the same 144 tiles every time', async ({ page }) => {
  await page.goto('/')
  await expect(map(page)).toBeVisible()
  await expect(node(page, 1)).toHaveAttribute('aria-current', 'step')
  await expect(node(page, 2)).toBeDisabled()
  await play(page, 1).tap()
  await expect(page.locator('.tile')).toHaveCount(144)
  await expect(status(page)).toContainText('Level 1')
  const first = await faces(page)
  await page.evaluate(() => localStorage.clear())
  await page.goto('/')
  await play(page, 1).tap()
  expect(await faces(page)).toEqual(first)
})

test('looking at the map does not save a game', async ({ page }) => {
  await page.goto('/')
  await expect(map(page)).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  expect(await page.evaluate((k) => localStorage.getItem(k), GAME_KEY)).toBeNull()
})

test('a win is saved at once, opens the next level and keeps its stars after a reload', async ({ page }) => {
  const { text, pairs } = nearlyWon(8, 1, { hintsUsed: 5 })
  await openSave(page, { game: text, levels: wonUpTo(7) })
  await expect(status(page)).toContainText('Level 8')
  await tileById(page, pairs[0]?.[0] ?? 0).tap()
  await tileById(page, pairs[0]?.[1] ?? 0).tap()
  // Before the card of the last pair has gone, and without a button.
  await expect.poll(() => savedStars(page)).toMatchObject({ 8: 2 })
  await expect(card(page)).toBeVisible()
  await expect(card(page)).toContainText('Level 8 is clear.')
  await expect(page.getByTestId('win-stars')).toHaveAccessibleName('2 of 3 stars')
  await expect(card(page)).toContainText('3 hints or fewer (you used 5)')
  await expect(card(page)).toContainText('2 more levels to a new board: The Bridge')
  await expect(card(page).getByRole('button', { name: s.nextLevel })).toBeFocused()
  await page.reload()
  await expect(map(page)).toBeVisible()
  await expect(node(page, 8)).toHaveAccessibleName('Level 8, 2 of 3 stars')
  await expect(page.getByTestId('map-stars')).toContainText('23 of 150')
  await expect(play(page, 9)).toBeVisible()
  await expect(node(page, 10)).toHaveAccessibleName('Level 10, Hard, locked')
})

test('Next level starts the next level, on the new board after the tenth', async ({ page }) => {
  const { text, pairs } = nearlyWon(10)
  await openSave(page, { game: text, levels: wonUpTo(9) })
  await tapPair(page, pairs[0])
  await expect(card(page)).toContainText('The next level has a new board: The Bridge')
  await expect(page.getByTestId('win-stars')).toHaveAccessibleName('3 of 3 stars')
  await card(page).getByRole('button', { name: s.nextLevel }).tap()
  await expect(status(page)).toContainText('Level 11')
  await expect(status(page)).toContainText('The Bridge')
  await expect(page.locator('.tile')).toHaveCount(144)
  await expect(tool(page, s.menu)).toBeFocused()
  await page.reload()
  await expect(status(page)).toContainText('Level 11')
})

test('after level 50 the levels go on', async ({ page }) => {
  const { text, pairs } = nearlyWon(50)
  await openSave(page, { game: text, levels: wonUpTo(49) })
  await tapPair(page, pairs[0])
  await card(page).getByRole('button', { name: s.map }).tap()
  await expect(page.locator('.node')).toHaveCount(60)
  await expect(page.getByTestId('map-stars')).toContainText('150 of 180')
  await play(page, 51).tap()
  await expect(status(page)).toContainText('Level 51')
})

test('a finished level can be played again; fewer stars change nothing, more are kept', async ({ page }) => {
  await openSave(page, { levels: { 1: 2, 2: 2, 3: 3 } })
  await node(page, 2).tap()
  await expect(status(page)).toContainText('Level 2')
  await expect(page.locator('.tile')).toHaveCount(144)
  const worse = nearlyWon(2, 1, { hintsUsed: 9, shufflesUsed: 1 })
  await openSave(page, { game: worse.text, levels: { 1: 2, 2: 2, 3: 3 } })
  await tapPair(page, worse.pairs[0])
  await expect(page.getByTestId('win-stars')).toHaveAttribute('data-stars', '1')
  expect(await savedStars(page)).toEqual({ 1: 2, 2: 2, 3: 3 })
  const better = nearlyWon(2)
  await openSave(page, { game: better.text, levels: { 1: 2, 2: 2, 3: 3 } })
  await tapPair(page, better.pairs[0])
  await expect(card(page)).toContainText('7 more levels to a new board')
  expect(await savedStars(page)).toEqual({ 1: 2, 2: 3, 3: 3 })
})

test('an undone shuffle still costs the star', async ({ page }) => {
  const { text, pairs } = nearlyWon(1, 2)
  await openSave(page, { game: text })
  await tool(page, s.shuffle).tap()
  await tool(page, s.undo).tap()
  await tapPair(page, pairs[0])
  await tapPair(page, pairs[1])
  await expect(page.getByTestId('win-stars')).toHaveAttribute('data-stars', '2')
})

test('the map keeps the game in progress; another level asks first', async ({ page }) => {
  await openSave(page, { levels: wonUpTo(4) })
  await play(page, 5).tap()
  await playHintedPair(page)
  const before = await faces(page)
  await tool(page, s.menu).tap()
  await sheetButton(page, s.map).tap()
  await expect(map(page)).toBeVisible()
  await expect(tool(page, s.menu)).toBeFocused()
  await node(page, 5).tap()
  expect(await faces(page)).toEqual(before)
  await tool(page, s.menu).tap()
  await sheetButton(page, s.map).tap()
  await node(page, 3).tap()
  await expect(sheet(page)).toHaveAccessibleName('Level 3')
  await expect(sheet(page)).toContainText(s.endNote)
  await sheetButton(page, s.close).tap()
  await play(page, 5).tap()
  expect(await faces(page)).toEqual(before)
  await tool(page, s.menu).tap()
  await sheetButton(page, s.map).tap()
  await node(page, 3).tap()
  await sheetButton(page, s.start).tap()
  await expect(status(page)).toContainText('Level 3')
  expect(await tilesLeft(page)).toBe(144)
})

test('on the map the Menu has no Map and no Restart', async ({ page }) => {
  await page.goto('/')
  await tool(page, s.menu).tap()
  await expect(sheetButton(page, s.settings)).toBeFocused()
  await expect(sheetButton(page, s.map)).toHaveCount(0)
  await expect(sheetButton(page, s.restart)).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(tool(page, s.menu)).toBeFocused()
})

for (const layout of ['easy2', 'hard2'] as const) {
  test(`a ${layout} game saved before the levels opens unchanged, without a level, also by way of the map`, async ({ page }) => {
    await page.goto(`/?layout=${layout}&seed=7`)
    await playHintedPair(page)
    await expect(page.locator('.tile.going')).toHaveCount(0)
    const before = await faces(page)
    const old = await page.evaluate((k) => {
      const saved = JSON.parse(localStorage.getItem(k) ?? '{}')
      delete saved.game.level
      delete saved.game.shufflesUsed
      return JSON.stringify(saved)
    }, GAME_KEY)
    await openSave(page, { game: old })
    expect(await faces(page)).toEqual(before)
    await expect(status(page)).not.toContainText('Level')
    await tool(page, s.menu).tap()
    await sheetButton(page, s.map).tap()
    await tool(page, s.continueGame).tap()
    expect(await faces(page)).toEqual(before)
  })
}

test('the last pair of a game saved before the levels: no stars, no progress, and on to the map', async ({ page }) => {
  const { text, pairs } = nearlyWon(1)
  const { level, shufflesUsed, ...game } = JSON.parse(text).game
  expect([level, shufflesUsed]).toEqual([1, 0])
  await openSave(page, { game: JSON.stringify({ v: 1, game, elapsedMs: 0 }) })
  await tapPair(page, pairs[0])
  await expect(card(page)).toContainText(`${s.normal} · 144`)
  await expect(page.getByTestId('win-stars')).toHaveCount(0)
  await card(page).getByRole('button', { name: s.map }).tap()
  await expect(play(page, 1)).toBeVisible()
  expect(await savedStars(page)).toBeNull()
})

test('two windows: each keeps the stars the other has won', async ({ context }) => {
  const a = await context.newPage()
  const mine = nearlyWon(3)
  await openSave(a, { game: mine.text, levels: wonUpTo(2, 1) })
  const b = await context.newPage()
  await b.goto('/')
  await expect(status(b)).toContainText('Level 3')
  await a.evaluate((k) => localStorage.setItem(k, JSON.stringify({ v: 1, levels: { 1: 3, 2: 1, 5: 2 } })), LEVELS_KEY)
  await tapPair(b, mine.pairs[0])
  await expect(card(b)).toBeVisible()
  expect(await savedStars(b)).toEqual({ 1: 3, 2: 1, 3: 3, 5: 2 })
  await tool(a, s.menu).tap()
  await sheetButton(a, s.map).tap()
  await expect(node(a, 1)).toHaveAccessibleName('Level 1, 3 of 3 stars')
  await expect(node(a, 5)).toHaveAccessibleName('Level 5, Hard, 2 of 3 stars')
})

test('damaged progress never stops the game and keeps the good levels', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await openSave(page, { levels: wonUpTo(1) })
  for (const [text, next] of [['{"v":1,"lev', 1], ['{"v":1,"levels":{"1":3,"2":"x","3":7,"900000":3}}', 2]] as const) {
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [LEVELS_KEY, text] as const)
    await page.reload()
    await expect(play(page, next)).toBeVisible()
  }
  expect(errors).toEqual([])
})

test('the map with the keyboard: finished levels and the current one are in reach, locked ones are not', async ({ page }) => {
  await openSave(page, { levels: wonUpTo(2) })
  await node(page, 1).focus()
  await page.keyboard.press('Tab')
  await expect(node(page, 2)).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(node(page, 3)).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(play(page, 3)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(status(page)).toContainText('Level 3')
})

test('a double tap on Map starts no level', async ({ page }) => {
  const { text, pairs } = nearlyWon(2)
  await openSave(page, { game: text, levels: wonUpTo(1) })
  await tapPair(page, pairs[0])
  const box = await card(page).getByRole('button', { name: s.map }).boundingBox()
  if (!box) throw new Error('no Map button')
  await page.evaluate(([x, y]) => {
    // Both taps from inside the page: the second right after the map has come.
    const tap = () => document.elementFromPoint(x ?? 0, y ?? 0)?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    new MutationObserver((_, observer) => {
      if (!document.querySelector('[data-testid="map"]')) return
      observer.disconnect()
      tap()
    }).observe(document.body, { subtree: true, childList: true })
    tap()
  }, [box.x + box.width / 2, box.y + box.height / 2])
  await expect(map(page)).toBeVisible()
  await page.waitForTimeout(400)
  await expect(map(page)).toBeVisible()
})
