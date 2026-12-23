import type { MouseEvent, ReactNode } from 'react'
import { liveTiles, pairsLeft, status } from '../core/game.ts'
import { useT } from '../i18n/index.ts'
import { Board } from './Board.tsx'
import type { Clock } from './clock.ts'
import type { UiState } from './gameReducer.ts'
import type { Settings } from './settings.ts'
import { StatusBar } from './StatusBar.tsx'
import { Toast } from './Toast.tsx'
import { ToolBar } from './ToolBar.tsx'
import type { GameControls } from './useGame.ts'

interface Props {
  readonly ui: UiState
  readonly controls: GameControls
  readonly settings: Pick<Settings, 'highlightFree' | 'bigNumbers'>
  /** Play time, or null when the timer is off. */
  readonly clock: Clock | null
  readonly now: () => number
  /** Out of reach while a sheet or card is over it. */
  readonly inert: boolean
  /** Ignores taps for a moment. */
  readonly quiet: boolean
  /** The matched tiles flying into a card. */
  readonly flown: readonly number[]
  readonly onMenu: (e: MouseEvent<HTMLButtonElement>) => void
  /** Over the status line: the new-version notice. */
  readonly notice: ReactNode
  /** Over the table: the win card. */
  readonly children: ReactNode
}

/** The status line, the board and its buttons. */
export function BoardScreen({ ui, controls, settings, clock, now, inert, quiet, flown, onMenu, notice, children }: Props) {
  const t = useT()
  const { game } = ui
  const left = liveTiles(game).length
  return (
    <>
      <main className={quiet ? 'main quiet' : 'main'} inert={inert}>
        <div className="line">
          <StatusBar layout={game.layout} level={game.level} tilesLeft={left} pairs={pairsLeft(game)} status={status(game)} clock={clock} now={now} />
          {notice}
        </div>
        <Board
          game={game}
          event={ui.event}
          seq={ui.seq}
          leaving={ui.leaving.flatMap((l) => l.ids)}
          flown={flown}
          highlightFree={settings.highlightFree}
          bigNumbers={settings.bigNumbers}
          onTap={controls.tap}
        >
          {children}
        </Board>
      </main>
      <ToolBar
        inert={inert}
        canHint={left > 0}
        canUndo={game.history.length > 0}
        canShuffle={left >= 2}
        onMenu={onMenu}
        onHint={controls.hint}
        onUndo={controls.undo}
        onShuffle={controls.shuffle}
      />
      {ui.toast && <Toast key={ui.toast.seq} message={t(ui.toast.key)} />}
    </>
  )
}
