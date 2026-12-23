/** Seconds from the notice to the restart. */
export const NOTICE_SECONDS = 60
/** At least this many are left when the page comes back to the front. */
export const RETURN_SECONDS = 10

/**
 * The notice before a new version. `due`: the restart waits for a quiet moment; `switching`: the new version
 * is taking over; `later`: put off until the game is over (or the next launch).
 */
export interface Notice {
  readonly phase: 'none' | 'counting' | 'due' | 'switching' | 'later'
  readonly left: number
  /** The notice shows: not for a restart at launch or one that was put off. */
  readonly bar: boolean
  /** Due at launch, as long as nobody has touched the game. */
  readonly launch?: true
}

export type NoticeAction =
  /** A new version is ready to start. */
  | { readonly type: 'ready' }
  /** Another window started it: this one still runs the old one. */
  | { readonly type: 'taken' }
  /** It is ready at launch, before the first tap: nothing to interrupt. */
  | { readonly type: 'atLaunch' }
  /** The player has touched the game before that restart. */
  | { readonly type: 'touched' }
  | { readonly type: 'tick' }
  /** The page came back to the front. */
  | { readonly type: 'returned' }
  | { readonly type: 'restart' }
  | { readonly type: 'later' }
  /** The player leaves a won board. */
  | { readonly type: 'gameOver' }
  | { readonly type: 'switching' }
  | { readonly type: 'failed' }

export const NO_NOTICE: Notice = { phase: 'none', left: NOTICE_SECONDS, bar: false }
const COUNTING: Notice = { phase: 'counting', left: NOTICE_SECONDS, bar: true }

export function noticeReducer(n: Notice, { type }: NoticeAction): Notice {
  const { phase, left } = n
  switch (type) {
    case 'ready':
      return phase === 'none' || phase === 'later' ? COUNTING : n
    case 'taken':
      return phase === 'none' ? COUNTING : n
    case 'atLaunch':
      return phase === 'none' ? { phase: 'due', left: 0, bar: false, launch: true } : n
    case 'touched':
      return phase === 'due' && n.launch ? COUNTING : n
    case 'tick':
      if (phase !== 'counting') return n
      return left > 1 ? { ...n, left: left - 1 } : { ...n, left: 0, phase: 'due' }
    case 'returned':
      return phase === 'counting' && left < RETURN_SECONDS ? { ...n, left: RETURN_SECONDS } : n
    case 'restart':
      return phase === 'counting' ? { ...n, phase: 'due' } : n
    case 'later':
      return phase === 'counting' ? { ...NO_NOTICE, phase: 'later' } : n
    case 'gameOver':
      return phase === 'later' ? { ...n, phase: 'due' } : n
    case 'switching':
      return phase === 'due' ? { ...n, phase: 'switching' } : n
    case 'failed':
      return phase === 'due' || phase === 'switching' ? NO_NOTICE : n
  }
}
