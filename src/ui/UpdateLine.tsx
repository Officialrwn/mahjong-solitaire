import type { MouseEvent } from 'react'
import { useT } from '../i18n/index.ts'
import { Icon } from './icons.tsx'
import { NOTICE_SECONDS, type NoticeAction } from './notice.ts'
import { Sheet } from './Sheet.tsx'
import { SheetButton } from './SheetButton.tsx'

interface LineProps {
  /** Seconds to the restart. */
  readonly left: number
  readonly onOpen: (e: MouseEvent<HTMLButtonElement>) => void
}

/**
 * The notice before a new version starts: one line that lies over the status line or the map's header, so the
 * board stays as it is. A tap opens the UpdateSheet. Screen readers hear it from UpdateNews.
 */
export function UpdateLine({ left, onOpen }: LineProps) {
  const t = useT()
  return (
    <button type="button" className="update" data-testid="update-line" aria-label={t('newVersionTitle')} aria-haspopup="dialog" onClick={onOpen}>
      <span>{t('newVersionLine', { n: left })}</span>
      <Icon name="chev" />
    </button>
  )
}

interface SheetProps {
  readonly left: number
  readonly send: (action: NoticeAction) => void
  readonly onClose: () => void
}

/** The notice in full. The countdown goes on while it is open, and after Close; the other two end the notice, and the sheet with it. */
export function UpdateSheet({ left, send, onClose }: SheetProps) {
  const t = useT()
  return (
    <Sheet title={t('newVersionTitle')} testId="sheet-update" onClose={onClose}>
      <p>{t('newVersion', { count: left })}</p>
      <div className="btnrow">
        <SheetButton kind="primary" label={t('restartNow')} onPress={() => send({ type: 'restart' })} />
        <SheetButton label={t('later')} onPress={() => send({ type: 'later' })} />
      </div>
      <SheetButton kind="quiet" label={t('close')} onPress={onClose} />
    </Sheet>
  )
}

/** Says the notice to a screen reader once: its text doesn't count down. Always there, so its change is announced. */
export function UpdateNews({ shown }: { shown: boolean }) {
  const t = useT()
  return (
    <div className="sr-only" role="status" data-testid="update-news">
      {shown ? t('newVersion', { count: NOTICE_SECONDS }) : ''}
    </div>
  )
}
