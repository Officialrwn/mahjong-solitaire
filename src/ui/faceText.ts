import type { Face } from '../core/tiles.ts'
import { isStringKey, type StringKey, type Translate } from '../i18n/index.ts'

const SUIT_NAME: Readonly<Record<string, StringKey>> = { d: 'dots', b: 'bamboo', c: 'chars' }
const GROUP_NAME: Readonly<Record<string, StringKey>> = { r: 'dragons', f: 'flowers', s: 'seasons' }
const WIND_LETTER: Readonly<Record<string, StringKey>> = { E: 'windLetterE', S: 'windLetterS', W: 'windLetterW', N: 'windLetterN' }

/** The corner index: the number on suits, flowers and seasons, the wind letter on winds, none on dragons. */
export function cornerIndex(face: Face, t: Translate): string {
  const kind = face[0]
  if (kind === 'w') {
    const key = WIND_LETTER[face[1] ?? '']
    return key ? t(key) : ''
  }
  return kind === 'r' ? '' : face.slice(1)
}

/** The tile's own name and its group ('' for suits and winds): "3 Bamboo", "East", "Plum" in "Flowers". */
export function cardName(face: Face, t: Translate): { readonly name: string; readonly group: string } {
  const kind = face[0] ?? ''
  const suit = SUIT_NAME[kind]
  if (suit) return { name: `${face.slice(1)} ${t(suit)}`, group: '' }
  const group = GROUP_NAME[kind]
  return { name: isStringKey(face) ? t(face) : face, group: group ? t(group) : '' }
}

/** A spoken name for the tile, e.g. "3 Bamboo", "East", "Flowers: Plum". */
export function faceName(face: Face, t: Translate): string {
  const { name, group } = cardName(face, t)
  return group ? `${group}: ${name}` : name
}
