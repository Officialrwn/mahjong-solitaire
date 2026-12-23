import type { LayoutId } from '../core/layouts.ts'
import type { StringKey } from '../i18n/index.ts'

/** A layout's name in a game outside the levels (Hard is called Normal). */
export const LAYOUT_NAME: Readonly<Record<LayoutId, StringKey>> = {
  easy2: 'easy',
  medium2: 'medium',
  hard2: 'normal',
  bridge: 'boardBridge',
  block: 'boardBlock',
  ring: 'boardRing',
  valley: 'boardValley',
}

/** Its name as a board of the levels, where today's Hard is The Table. */
export const boardName = (layout: LayoutId): StringKey => (layout === 'hard2' ? 'boardTable' : LAYOUT_NAME[layout])
