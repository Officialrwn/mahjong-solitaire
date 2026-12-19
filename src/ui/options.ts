import { LAYOUTS, type LayoutId } from '../core/layouts.ts'
import { isLanguage, type Language } from '../i18n/index.ts'
import { isTestBoard, type TestBoard } from './testBoards.ts'

export interface StartOptions {
  readonly layout: LayoutId
  /** Test hook: a fixed deal for `?seed=N`; null deals at random. */
  readonly seed: number | null
  /** Test hook: a small fixed board for `?board=stuck|noShuffle`; null for a normal deal. */
  readonly board: TestBoard | null
  /** Starting language from `?lang=en|vi` (default English). */
  readonly language: Language
}

const isLayout = (v: string | null): v is LayoutId => v !== null && Object.hasOwn(LAYOUTS, v)

/** Reads `?layout=easy|medium|turtle` (default easy), `?seed=N`, `?board=` and `?lang=` from a query string. */
export function readOptions(search: string): StartOptions {
  const qs = new URLSearchParams(search)
  const layout = qs.get('layout')
  const seed = qs.get('seed')
  const board = qs.get('board')
  const lang = qs.get('lang')
  return {
    layout: isLayout(layout) ? layout : 'easy',
    seed: seed !== null && /^\d{1,9}$/.test(seed) ? Number(seed) : null,
    board: isTestBoard(board) ? board : null,
    language: isLanguage(lang) ? lang : 'en',
  }
}
