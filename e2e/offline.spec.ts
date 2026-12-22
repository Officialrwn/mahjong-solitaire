import { expect, test } from '@playwright/test'
import { STRINGS, playHintedPair, sheet, tool } from './helpers.ts'

const loadedFonts = (family: string) =>
  `document.fonts.ready.then(() => [...document.fonts].filter((f) => f.family.includes('${family}') && f.status === 'loaded').length)`

test('after one visit the game loads and plays offline, with its fonts', async ({ page, context }) => {
  await page.goto('/?layout=easy2&seed=7&lang=vi')
  await expect(page.locator('.tile')).toHaveCount(36)
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('.tile')).toHaveCount(36)
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi')
  await playHintedPair(page, STRINGS.vi.hint)
  await tool(page, STRINGS.vi.menu).tap()
  await expect(sheet(page)).toContainText(STRINGS.vi.saved)
  expect(await page.evaluate(loadedFonts('Be Vietnam Pro'))).toBeGreaterThanOrEqual(2)
  expect(await page.evaluate(loadedFonts('TileCJK'))).toBe(1)
  const manifest = await page.evaluate(() => fetch('manifest.webmanifest').then((r) => r.json()))
  expect(manifest).toMatchObject({ name: 'Mahjong Solitaire', short_name: 'Mahjong', display: 'standalone' })
})
