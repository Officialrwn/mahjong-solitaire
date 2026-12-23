import { expect, type Locator, type Page } from '@playwright/test'
import en from '../src/i18n/en.json' with { type: 'json' }
import vi from '../src/i18n/vi.json' with { type: 'json' }

export const STRINGS = { en, vi } as const
export type Lang = keyof typeof STRINGS
export type Strings = (typeof STRINGS)[Lang]
export const LANGS: readonly Lang[] = ['en', 'vi']

export const status = (page: Page) => page.getByTestId('status')
export const tool = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
export const tileById = (page: Page, id: string | number) => page.locator(`.tile[data-id="${id}"]`)
export const sheet = (page: Page) => page.getByRole('dialog')
export const sheetButton = (page: Page, name: string) => sheet(page).getByRole('button', { name, exact: true })

/** Tiles left, read from the status (the number in either language). */
export async function tilesLeft(page: Page): Promise<number> {
  const left = page.getByTestId('tiles-left')
  const m = /(\d+)/.exec((await left.count()) > 0 ? await left.innerText() : '')
  return m ? Number(m[1]) : 0
}

/** A blocked tile that is on top of its stack, so a tap in its middle reaches it. */
export async function blockedTile(page: Page): Promise<Locator> {
  const id = await page.locator('.tile[data-free="false"]').evaluateAll((els) => {
    const onTop = els.find((el) => {
      const r = el.getBoundingClientRect()
      return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
    })
    return onTop?.getAttribute('data-id') ?? null
  })
  if (id === null) throw new Error('no blocked tile on top')
  return tileById(page, id)
}

/** Shows a hint and returns the two ids it rings. */
export async function hintPair(page: Page, hint = en.hint): Promise<[string, string]> {
  await tool(page, hint).tap()
  const ringed = page.locator('.tile.hint')
  await expect(ringed).toHaveCount(2)
  const [a, b] = await ringed.evaluateAll((els) => els.map((el) => el.getAttribute('data-id') ?? ''))
  return [a ?? '', b ?? '']
}

/** Skips the tile card a match brings (family feature off) with a tap on its scrim, if it still shows. */
export async function skipTileCard(page: Page) {
  const layer = page.getByTestId('tile-card-layer')
  if ((await layer.count()) > 0) await layer.tap({ position: { x: 4, y: 4 }, timeout: 1500 }).catch(() => {})
  await expect(layer).toHaveCount(0)
}

export async function playHintedPair(page: Page, hint = en.hint) {
  const before = await tilesLeft(page)
  const [a, b] = await hintPair(page, hint)
  await tileById(page, a).tap()
  await tileById(page, b).tap()
  await expect.poll(() => tilesLeft(page)).toBe(before - 2)
  await skipTileCard(page)
}

/** Plays hinted pairs (shuffling from the No moves left sheet if it comes) until the win card shows. */
export async function playToWin(page: Page, s: Strings = en) {
  const card = page.getByTestId('win-card')
  for (let turn = 0; turn < 60 && !(await card.isVisible()); turn++) {
    await expect(page.locator('.tile.going')).toHaveCount(0)
    if (await page.getByTestId('sheet-stuck').isVisible()) await sheetButton(page, s.shuffle).tap()
    else if ((await status(page).getAttribute('data-state')) === 'won') await expect(card).toBeVisible()
    else await playHintedPair(page, s.hint)
  }
  await expect(card).toBeVisible()
}
