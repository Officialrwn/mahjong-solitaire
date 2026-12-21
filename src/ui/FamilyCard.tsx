import { MatchCard } from './MatchCard.tsx'
import { Portrait } from './Portrait.tsx'

/** What the card shows. */
export interface CardFace {
  readonly name: string
  readonly relation: string
  readonly photo: string | null
}

interface Props {
  readonly face: CardFace
  /** The matched tiles' ids: their faces fly into the card. */
  readonly ids: readonly number[]
  /** Only cross-fade (prefers-reduced-motion). */
  readonly reduced: boolean
  readonly onClosed: () => void
}

/** "Cháu nội, con của Minh" on two lines, as on the mockup's card. */
const relationLines = (text: string) => {
  const at = text.indexOf(', ')
  return at < 0 ? [text] : [text.slice(0, at + 1), text.slice(at + 2)]
}

/** A family member's card: name, relation and photo (see MatchCard for how it comes and goes). */
export function FamilyCard({ face, ids, reduced, onClosed }: Props) {
  return (
    <MatchCard kind="family" label={face.relation ? `${face.name}, ${face.relation}` : face.name} ids={ids} reduced={reduced} onClosed={onClosed}>
      <span className="fname">{face.name}</span>
      {face.relation && (
        <span className="frel">
          {relationLines(face.relation).map((line) => (
            <span key={line}>{line}</span>
          ))}
        </span>
      )}
      <Portrait className="fpic" name={face.name} photo={face.photo} />
    </MatchCard>
  )
}
