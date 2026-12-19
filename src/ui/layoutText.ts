import type { LayoutId } from '../core/layouts.ts'
import type { StringKey } from '../i18n/index.ts'

interface LayoutText {
  readonly name: StringKey
  readonly about: StringKey
  readonly note?: StringKey
}

/** The layouts in the order the New game sheet lists them, with their strings (Turtle is called Normal). */
export const LAYOUT_TEXT: Readonly<Record<LayoutId, LayoutText>> = {
  easy: { name: 'easy', about: 'easyD' },
  medium: { name: 'medium', about: 'mediumD' },
  turtle: { name: 'normal', about: 'normalD', note: 'normalNote' },
}

export const LAYOUT_ORDER: readonly LayoutId[] = ['easy', 'medium', 'turtle']
