import type { LayoutId } from '../core/layouts.ts'
import type { StringKey } from '../i18n/index.ts'

interface LayoutText {
  readonly name: StringKey
  readonly about: StringKey
}

/** The layouts in the order the New game sheet lists them, with their strings (Hard is called Normal). */
export const LAYOUT_TEXT: Readonly<Record<LayoutId, LayoutText>> = {
  easy2: { name: 'easy', about: 'easyD' },
  medium2: { name: 'medium', about: 'mediumD' },
  hard2: { name: 'normal', about: 'normalD' },
}

export const LAYOUT_ORDER: readonly LayoutId[] = ['easy2', 'medium2', 'hard2']
