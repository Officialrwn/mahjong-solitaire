import { expect, type Page } from '@playwright/test'
import { dealLayout, type GameState } from '../src/core/game.ts'
import { levelDeal, levelGame } from '../src/core/levels.ts'
import { seededRng } from '../src/core/rng.ts'
import { replay } from '../src/core/testHelpers.ts'
import { skipTileCard, tileById, type Lang } from './helpers.ts'

export type Pair = readonly [number, number]
export const GAME_KEY = 'mahjong.game.v1'
export const LEVELS_KEY = 'mahjong.levels.v1'
export const SETTINGS_KEY = 'mahjong.settings.v1'

/** The save of a level played by its known solution until `left` pairs are left, and those pairs in order. */
export function nearlyWon(level: number, left = 1, counts: Partial<Pick<GameState, 'hintsUsed' | 'shufflesUsed'>> = {}): { text: string; pairs: Pair[] } {
  const { layout, seed } = levelDeal(level)
  const { order } = dealLayout(layout, seededRng(seed))
  const game = { ...replay(levelGame(level), order.slice(0, order.length - left)), ...counts }
  return { text: JSON.stringify({ v: 1, game, elapsedMs: 61_000 }), pairs: order.slice(order.length - left) }
}

interface Saved {
  readonly game?: string
  readonly levels?: Readonly<Record<number, number>>
  readonly settings?: object
}

/** Opens the app with these saves in place, as after an earlier visit. */
export async function openSave(page: Page, { game, levels, settings }: Saved, lang: Lang = 'en') {
  await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>blank</title>' }))
  await page.goto('/blank')
  const items: [string, string][] = [
    ...(game ? [[GAME_KEY, game] as [string, string]] : []),
    ...(levels ? [[LEVELS_KEY, JSON.stringify({ v: 1, levels })] as [string, string]] : []),
    [SETTINGS_KEY, JSON.stringify({ v: 1, settings: { language: lang, ...settings } })],
  ]
  await page.evaluate((all) => {
    localStorage.clear()
    for (const [key, value] of all) localStorage.setItem(key, value)
  }, items)
  await page.goto('/')
  await expect(page.getByTestId('app-root')).toBeVisible()
}

export async function tapPair(page: Page, pair: Pair | undefined) {
  if (!pair) throw new Error('no pair left')
  await tileById(page, pair[0]).tap()
  await tileById(page, pair[1]).tap()
  await skipTileCard(page)
}

export const node = (page: Page, level: number) => page.locator(`.node[data-level="${level}"]`)
export const savedStars = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}').levels ?? null, LEVELS_KEY)
/** The first `n` levels won with this many stars. */
export const wonUpTo = (n: number, stars = 3): Record<number, number> => Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, stars]))
