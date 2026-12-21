import { useT } from '../i18n/index.ts'
import type { PersonView } from './familyView.ts'
import { Icon } from './icons.tsx'
import { Portrait } from './Portrait.tsx'
import { Sheet } from './Sheet.tsx'
import { SheetButton } from './SheetButton.tsx'

interface Props {
  /** The family, or null when there is none (or it is still loading). */
  readonly people: readonly PersonView[] | null
  readonly onBack: () => void
  readonly onClose: () => void
}

/** Settings → Your family: read-only. The family is set up in a folder next to the game, not on the phone. */
export function FamilySheet({ people, onBack, onClose }: Props) {
  const t = useT()
  return (
    <Sheet title={t('yourFamily')} testId="sheet-family" onClose={onClose}>
      <p className="privacy">
        <Icon name="people" />
        <span>{t('setBy')}</span>
      </p>
      {people && people.length > 0 ? (
        <ul className="famlist" data-testid="family-list">
          {people.map((p) => (
            <li key={p.id} className="fam">
              <Portrait className="av" name={p.name} photo={p.photo} />
              <span>
                <b>{p.name}</b>
                {p.relation && <small>{p.relation}</small>}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="nofam" data-testid="no-family">{t('noFamily')}</p>
      )}
      <p className="note famnote">{t('famNote')}</p>
      <SheetButton kind="primary" label={t('back')} onPress={onBack} />
    </Sheet>
  )
}
