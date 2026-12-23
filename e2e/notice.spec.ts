import { expect, type Page } from '@playwright/test'
import { nearlyWon, openSave, wonUpTo } from './levelHelpers.ts'
import { LANGS, STRINGS, sheet, sheetButton, tool } from './helpers.ts'
import { answer, deploy, expectRelease, faces, line, ready, startGame, test, watch } from './updateHelpers.ts'

// Service workers installing and starting take their time on a busy machine.
test.describe.configure({ timeout: 90_000 })

const rects = (page: Page) => page.locator('.board, .tile').evaluateAll((els) => els.map((el) => JSON.stringify(el.getBoundingClientRect())))

for (const lang of LANGS) {
  const text = STRINGS[lang]
  test(`the notice in full, and Restart now goes on in the same game, in ${lang}`, async ({ page, server }) => {
    const seen = await watch(page)
    await openSave(page, { game: nearlyWon(12, 40).text, levels: wonUpTo(11), settings: { timer: true } }, lang)
    await ready(page)
    const before = await faces(page)
    await deploy(page, server, 'b')
    await expect(line(page)).toBeVisible()
    await expect(line(page)).toHaveText(new RegExp(`^${text.newVersionLine.replace('{{n}}', '(60|5\\d)')}$`))
    await expect(page.getByTestId('update-news')).toHaveText(text.newVersion_other.replace('{{count}}', '60'))
    await line(page).tap()
    await expect(sheet(page)).toHaveAccessibleName(text.newVersionTitle)
    await expect(sheet(page)).toContainText(new RegExp(text.newVersion_other.replace('{{count}}', '(60|[45]\\d)')))
    const loads = seen.loads
    await sheetButton(page, text.restartNow).tap()
    await expectRelease(page, 'b')
    await expect(line(page)).toHaveCount(0)
    expect(await faces(page)).toEqual(before)
    // It was 1:01; the seconds played since are kept too, though no move was made.
    await expect(page.getByTestId('timer')).toHaveText(/^1:(0[1-9]|[1-3]\d)$/)
    await page.waitForTimeout(1500)
    await expect(line(page)).toHaveCount(0)
    expect(seen.loads).toBe(loads + 1)
    expect(seen.errors).toEqual([])
  })
}

for (const lang of LANGS) {
  test(`the notice moves and shrinks nothing, and its tap area never takes a tile's tap, in ${lang}`, async ({ page, server }) => {
    await openSave(page, { game: nearlyWon(12, 72).text, levels: wonUpTo(11) }, lang)
    await ready(page)
    await page.evaluate(() => document.fonts.ready)
    const sizes = [[393, 659], [375, 553], [734, 340]] as const
    const before = new Map<number, string[]>()
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(200)
      before.set(width, await rects(page))
    }
    await deploy(page, server, 'b')
    await expect(line(page)).toBeVisible()
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(200)
      expect(await rects(page), `${width}×${height}`).toEqual(before.get(width))
      expect(await tapProblems(page), `${width}×${height}`).toEqual([])
    }
    // On the map it lies over the header, and the levels stay where they are.
    await tool(page, STRINGS[lang].menu).tap()
    await sheetButton(page, STRINGS[lang].map).tap()
    const same = await page.evaluate(() => {
      const [head, box] = ['.maphead', '.update'].map((q) => document.querySelector(q)?.getBoundingClientRect())
      return head && box && head.height >= 44 && box.height === head.height && box.top === head.top && box.width === head.width
    })
    expect(same).toBe(true)
  })
}

for (const lang of LANGS) {
  test(`the new-version sheet fits sideways without scrolling, in ${lang}`, async ({ page, server }) => {
    await page.setViewportSize({ width: 734, height: 340 })
    await openSave(page, { game: nearlyWon(12, 40).text, levels: wonUpTo(11) }, lang)
    await ready(page)
    await deploy(page, server, 'b')
    await line(page).tap()
    await expect(sheet(page)).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    expect(await sheet(page).evaluate((el) => [el.scrollHeight - el.clientHeight, el.scrollWidth - el.clientWidth])).toEqual([0, 0])
  })
}

test('a tap at launch, before a waiting version starts, brings the notice in place of the restart', async ({ page, server }) => {
  await startGame(page)
  await deploy(page, server, 'b')
  await answer(page, STRINGS.en.later)
  await expect(line(page)).toHaveCount(0)
  // The clock stands still over the launch, so the tap comes after the version is ready and before it starts.
  await page.clock.install()
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000)
  await page.reload()
  await ready(page)
  await page.waitForTimeout(500)
  await tool(page, STRINGS.en.menu).tap()
  await page.clock.runFor(3000)
  await expect(line(page)).toBeVisible()
  await expect(page.getByTestId('sheet-menu')).toBeVisible()
  await expectRelease(page, 'a')
})

const blockStorage = (page: Page) =>
  page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('blocked', 'SecurityError')
      },
    }),
  )

test('with localStorage blocked, a launch with no game started still moves to the waiting version', async ({ page, server }) => {
  await blockStorage(page)
  await startGame(page)
  await deploy(page, server, 'b')
  await answer(page, STRINGS.en.restartNow)
  await expect(line(page)).toHaveCount(0)
  await expectRelease(page, 'a')
  await page.reload()
  await expectRelease(page, 'b')
  await expect(page.getByTestId('map')).toBeVisible()
})

test('with localStorage blocked, Restart now keeps the game on screen and does not restart', async ({ page, server }) => {
  await blockStorage(page)
  await startGame(page)
  const seen = await watch(page)
  const before = await faces(page)
  await deploy(page, server, 'b')
  await answer(page, STRINGS.en.restartNow)
  await expect(line(page)).toHaveCount(0)
  await page.waitForTimeout(1500)
  expect(await faces(page)).toEqual(before)
  await expectRelease(page, 'a')
  expect(seen).toEqual({ loads: 0, errors: [] })
})

/** Where a tap goes to the wrong thing around the notice, and any of its text that is cut off. */
const tapProblems = (page: Page) =>
  page.evaluate(() => {
    const out: string[] = []
    const line = document.querySelector('.update')
    const box = line?.getBoundingClientRect()
    if (!line || !box) return ['no notice']
    const words = line.querySelector('span')?.getBoundingClientRect()
    if (line.scrollWidth > line.clientWidth || !words || words.left < box.left || words.right > box.right || words.height > box.height) out.push('cut off')
    const tiles = [...document.querySelectorAll('.tile')].map((el) => el.getBoundingClientRect())
    for (let y = box.top + 1; y < box.top + 44; y += 3) {
      for (let x = box.left + 2; x < box.right; x += 7) {
        const hit = document.elementFromPoint(x, y)
        const onTile = tiles.some((r) => x > r.left && x < r.right && y > r.top && y < r.bottom)
        if (onTile ? !hit?.closest('.tile') : !hit?.closest('.update, .tile')) out.push(`${x},${y}: ${hit?.className}`)
      }
    }
    return out
  })
