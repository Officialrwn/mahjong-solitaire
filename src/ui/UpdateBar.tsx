import { useT } from '../i18n/index.ts'
import { NOTICE_SECONDS, type Notice, type NoticeAction } from './notice.ts'
import { focusHome } from './Sheet.tsx'

interface Props {
  readonly notice: Notice
  readonly send: (action: NoticeAction) => void
}

/** The notice before a new version starts, above the board or the map. Screen readers hear it from UpdateNews. */
export function UpdateBar({ notice, send }: Props) {
  const t = useT()
  if (!notice.bar) return null
  const later = () => {
    send({ type: 'later' })
    focusHome()
  }
  return (
    <div className="update" data-testid="update-bar">
      <p aria-hidden="true">{t('newVersion', { count: notice.left })}</p>
      <button type="button" className="tbtn" onClick={() => send({ type: 'restart' })}>
        {t('restartNow')}
      </button>
      <button type="button" className="tbtn" onClick={later}>
        {t('later')}
      </button>
    </div>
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
