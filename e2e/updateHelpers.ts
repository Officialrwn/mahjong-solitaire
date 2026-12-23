import { expect, test as base, type Page } from '@playwright/test'
import { STRINGS, playHintedPair, sheetButton, tool } from './helpers.ts'
import { startServer, type Release, type UpdateServer } from './updateServer.mjs'

export const test = base.extend<{ server: UpdateServer }>({
  // eslint-disable-next-line no-empty-pattern -- Playwright wants a pattern here
  server: async ({}, provide) => {
    const server = await startServer('a')
    await provide(server)
    await server.close()
  },
  baseURL: async ({ server }, provide) => provide(server.url),
})

export const line = (page: Page) => page.getByTestId('update-line')
/** Opens the notice and presses one of its buttons. */
export const answer = async (page: Page, name: string) => {
  await line(page).tap()
  await sheetButton(page, name).tap()
}
export const faces = (page: Page) => page.locator('.tile').evaluateAll((els) => els.map((el) => `${el.getAttribute('data-id')}:${el.getAttribute('aria-label')}`))
export const expectRelease = (page: Page, release: Release) => expect(page.locator('meta[name="release"]')).toHaveAttribute('content', release, { timeout: 15_000 })

/** Counts how often the page loads, and collects its errors. */
export async function watch(page: Page) {
  const seen = { loads: 0, errors: [] as string[] }
  page.on('load', () => seen.loads++)
  page.on('pageerror', (e) => seen.errors.push(e.message))
  return seen
}

/** Waits until the service worker is in charge and this page listens for new versions. */
export const ready = (page: Page) => page.waitForFunction(async () => navigator.serviceWorker.controller !== null && (await caches.has('mahjong-notice')))

/** The page goes to the background or comes back, as when switching apps. */
export const setHidden = (page: Page, hidden: boolean) =>
  page.evaluate((h) => {
    Object.defineProperty(document, 'hidden', { value: h, configurable: true })
    Object.defineProperty(document, 'visibilityState', { value: h ? 'hidden' : 'visible', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  }, hidden)

/** Level 1 with a pair played, on release a. */
export async function startGame(page: Page) {
  await page.goto('/')
  await tool(page, STRINGS.en.playLevel.replace('{{n}}', '1')).tap()
  await playHintedPair(page)
  await ready(page)
}

/** Deploys a release and comes back to the front, which looks for it, after a key: an untouched launch restarts without the notice. */
export async function deploy(page: Page, server: UpdateServer, release: Release) {
  await page.keyboard.press('Shift')
  server.deploy(release)
  await setHidden(page, true)
  await setHidden(page, false)
}
