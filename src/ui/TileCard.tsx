import type { Face } from '../core/tiles.ts'
import { useT } from '../i18n/index.ts'
import { cardName } from './faceText.ts'
import { MatchCard } from './MatchCard.tsx'
import { TileFace } from './TileFace.tsx'

interface Props {
  readonly face: Face
  /** The matched tiles' ids: their faces fly into the card. */
  readonly ids: readonly number[]
  /** Only cross-fade (prefers-reduced-motion). */
  readonly reduced: boolean
  readonly bigNumbers: boolean
  readonly onLeave: () => void
  readonly onClosed: () => void
}

/** The matched tile, large, with its name under it (and its group for dragons, flowers and seasons). */
export function TileCard({ face, ids, reduced, bigNumbers, onLeave, onClosed }: Props) {
  const t = useT()
  const { name, group } = cardName(face, t)
  return (
    <MatchCard kind="tile" label={group ? `${name}, ${group}` : name} ids={ids} reduced={reduced} onLeave={onLeave} onClosed={onClosed}>
      <span className="ttile" data-aim>
        <span className="f">
          <TileFace face={face} bigNumbers={bigNumbers} t={t} />
        </span>
      </span>
      <span className="tname">{name}</span>
      {group && <span className="tgrp">{group}</span>}
    </MatchCard>
  )
}
