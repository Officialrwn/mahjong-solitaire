import { LAYOUTS, type LayoutId } from '../core/layouts.ts'

export interface StartOptions {
  readonly layout: LayoutId
  /** Test hook: a fixed deal for `?seed=N`; null deals at random. */
  readonly seed: number | null
}

const isLayout = (v: string | null): v is LayoutId => v !== null && Object.hasOwn(LAYOUTS, v)

/** Reads `?layout=easy|medium|turtle` (default easy) and `?seed=N` from a query string. */
export function readOptions(search: string): StartOptions {
  const qs = new URLSearchParams(search)
  const layout = qs.get('layout')
  const seed = qs.get('seed')
  return {
    layout: isLayout(layout) ? layout : 'easy',
    seed: seed !== null && /^\d{1,9}$/.test(seed) ? Number(seed) : null,
  }
}
