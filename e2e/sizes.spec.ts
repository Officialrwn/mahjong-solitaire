import { expect, test, type Page } from '@playwright/test'
import { LANGS, STRINGS, hintPair, status, tool, type Lang } from './helpers.ts'

type Size = readonly [width: number, height: number]
/** Drawn tile sizes (px) measured in the approved mockup: Easy, Medium, Hard. */
type Tiles = readonly [Size, Size, Size]

const LAYOUTS = ['easy2', 'medium2', 'hard2', 'bridge', 'block', 'ring', 'valley'] as const
const MEASURED: readonly (readonly [Size, Tiles])[] = [
  [[393, 659], [[77, 104], [64, 86], [54, 73]]],
  [[375, 553], [[62, 84], [52, 70], [44, 60]]],
  [[734, 340], [[67, 90], [54, 73], [45, 61]]],
]
/** Sizes without measured tiles: the existing test sizes, and the Home Screen app without its safe areas. */
const OTHERS: readonly Size[] = [[393, 852], [390, 844], [844, 390], [320, 568], [568, 320]]

/** What sticks out or is cut off, as text (empty when all is well). */
const problems = (page: Page) =>
  page.evaluate(() => {
    const out: string[] = []
    const box = (selector: string) => {
      const el = document.querySelector(selector)
      if (!el) throw new Error(`no ${selector}`)
      return el.getBoundingClientRect()
    }
    const inside = (r: DOMRect, area: DOMRect, side = 0) =>
      r.left >= area.left && r.top >= area.top && r.right + side <= area.right + 0.01 && r.bottom + side <= area.bottom + 0.01
    const s = document.scrollingElement
    if (!s || s.scrollWidth > innerWidth || s.scrollHeight > innerHeight) out.push('the page overflows')
    const area = box('.boardwrap')
    const bar = box('.tools')
    const line = box('.status')
    if (line.bottom > area.top + 0.01) out.push('the status line is over the board')
    if (bar.top < area.bottom - 0.01 && bar.left < area.right - 0.01) out.push('the buttons are over the board')
    const board = document.querySelector('.board')
    const side = board ? parseFloat(getComputedStyle(board).getPropertyValue('--s')) : 0
    for (const tile of document.querySelectorAll('.tile')) if (!inside(tile.getBoundingClientRect(), area, side)) out.push(`tile ${tile.getAttribute('data-id')} sticks out`)
    const words = (el: Element) => {
      const range = document.createRange()
      range.selectNodeContents(el)
      return range.getBoundingClientRect()
    }
    for (const el of document.querySelectorAll('.tbtn, .status > :not(.sr-only)')) {
      const text = el.textContent
      if (!inside(words(el), el.getBoundingClientRect())) out.push(`"${text}" is cut off`)
      if (!inside(el.getBoundingClientRect(), new DOMRect(0, 0, innerWidth, innerHeight))) out.push(`"${text}" is off the screen`)
      if (words(el).height > 1.6 * parseFloat(getComputedStyle(el).fontSize)) out.push(`"${text}" wraps`)
    }
    for (const el of document.querySelectorAll('.tbtn')) if (el.getBoundingClientRect().height < 44) out.push(`"${el.textContent}" is under 44 px high`)
    return out
  })

const drawn = (page: Page) =>
  page.locator('.tile').first().evaluate((el) => (el instanceof HTMLElement ? [el.offsetWidth, el.offsetHeight] : []))

async function checkBoards(page: Page, lang: (typeof LANGS)[number], tiles: Tiles | null) {
  for (const [i, layout] of LAYOUTS.entries()) {
    await page.goto(`/?layout=${layout}&seed=7&lang=${lang}`)
    await expect(page.getByTestId('board')).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    expect(await problems(page), layout).toEqual([])
    // The boards of the levels are at least as large as Hard.
    const want = tiles?.[Math.min(i, 2)]
    if (!want) continue
    const [w, h] = await drawn(page)
    expect(w, `${layout} width`).toBeGreaterThanOrEqual(want[0] - 1)
    expect(h, `${layout} height`).toBeGreaterThanOrEqual(want[1] - 1)
  }
}

/** Opens a new game with the timer on and this much play time already on it, by editing what the app saved. */
async function openWithTimer(page: Page, layout: string, lang: Lang, elapsedMs: number) {
  await page.goto(`/?layout=${layout}&seed=7&lang=${lang}`)
  await hintPair(page, STRINGS[lang].hint)
  await page.evaluate((ms) => {
    const key = 'mahjong.game.v1'
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key) ?? ''), elapsedMs: ms }))
    localStorage.setItem('mahjong.settings.v1', JSON.stringify({ v: 1, settings: { timer: true } }))
  }, elapsedMs)
  await page.goto(`/?lang=${lang}`)
  await expect(page.getByTestId('board')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

/** The status line is one line high (28 px), so the board has not moved, and no word is cut off or off the screen. */
async function oneLine(page: Page) {
  expect(await problems(page)).toEqual([])
  expect((await status(page).boundingBox())?.height).toBe(28)
}

test.skip(({ viewport }) => viewport !== null && viewport.width > viewport.height, 'these tests set their own screen sizes')

for (const lang of LANGS) {
  for (const [[width, height], tiles] of [...MEASURED, ...OTHERS.map((size) => [size, null] as const)]) {
    test(`the boards at ${width}×${height} in ${lang}: tiles large enough, nothing sticks out or is cut off`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await checkBoards(page, lang, tiles)
    })
  }

  test(`the Home Screen app at 393×852 in ${lang} keeps the safe areas free`, async ({ page }, info) => {
    test.skip(!info.project.name.startsWith('chromium'), 'only Chromium can set safe areas')
    await page.setViewportSize({ width: 393, height: 852 })
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34 } })
    await checkBoards(page, lang, [[85, 115], [67, 91], [56, 76]])
    expect((await status(page).boundingBox())?.y).toBe(59)
    const button = await tool(page, STRINGS[lang].menu).boundingBox()
    expect((button?.y ?? 0) + (button?.height ?? 0)).toBeLessThanOrEqual(852 - 34)
  })

  for (const [width, height] of [[320, 568], [340, 600], [357, 600], [360, 640], [374, 600], [375, 553], [393, 659], [568, 320]] as const) {
    test(`the status line with the timer stays on one line at ${width}×${height} in ${lang}`, async ({ page }) => {
      test.slow()
      await page.setViewportSize({ width, height })
      for (const layout of LAYOUTS) {
        await openWithTimer(page, layout, lang, (104 * 60 + 40) * 1000)
        await expect(page.getByTestId('timer')).toHaveText(/^104:4\d$/)
        await oneLine(page)
      }
      // The widest texts a game can show (20 pairs: at most 42 tiles are on top), put in place of the ones on
      // the board while a sheet stops the clock.
      const s = STRINGS[lang]
      await tool(page, s.menu).tap()
      for (const time of ['104:44', '119:59']) {
        for (const pair of [s.pairs_other.replace('{{count}}', '20'), s.noPairs]) {
          await page.evaluate((texts) => {
            document.querySelectorAll('.status > :not(.sr-only)').forEach((el, i) => (el.textContent = texts[i] ?? ''))
          }, [s.left.replace('{{n}}', '144'), pair, time])
          await oneLine(page)
        }
      }
    })
  }

  test(`the status line shows no layout name but still reads it out, in ${lang}`, async ({ page }) => {
    const s = STRINGS[lang]
    await page.goto(`/?layout=hard2&seed=7&lang=${lang}`)
    await expect(status(page)).toHaveText(new RegExp(`^${s.normal}${s.left.replace('{{n}}', '144')}`))
    const name = await status(page).getByText(s.normal, { exact: true }).boundingBox()
    expect(name?.width).toBeLessThanOrEqual(1)
  })
}
