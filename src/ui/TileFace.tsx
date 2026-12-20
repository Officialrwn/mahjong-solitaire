import type { Face } from '../core/tiles.ts'
import { faceArt } from './tileArt.tsx'
import { cornerIndex } from './faceText.ts'
import type { Translate } from '../i18n/index.ts'

/** The SVG face of a tile: art plus corner index; large numbers make the index 24 px bold and shrink the art. */
export function TileFace({ face, bigNumbers, t }: { face: Face; bigNumbers: boolean; t: Translate }) {
  const index = cornerIndex(face, t)
  const big = bigNumbers && index !== ''
  return (
    <svg viewBox="0 0 60 80" aria-hidden="true">
      {big ? <g transform="translate(9 12) scale(.82)">{faceArt(face)}</g> : faceArt(face)}
      {index && (
        <text
          x={bigNumbers ? 4 : 5}
          y={bigNumbers ? 22 : 14}
          fontSize={bigNumbers ? 24 : 13}
          fontFamily="Be Vietnam Pro, sans-serif"
          fontWeight={700}
          fill="var(--ink)"
          stroke="var(--face)"
          strokeWidth={bigNumbers ? 5 : 3}
          paintOrder="stroke"
        >
          {index}
        </text>
      )}
    </svg>
  )
}
