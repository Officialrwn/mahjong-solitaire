import { useEffect, useRef } from 'react'
import { liveTiles, pairsLeft, status } from '../core/game.ts'
import { Board } from './Board.tsx'
import { StatusBar } from './StatusBar.tsx'
import { Toast } from './Toast.tsx'
import { ToolBar } from './ToolBar.tsx'
import { TOASTS } from './gameReducer.ts'
import type { StartOptions } from './options.ts'
import type { Settings } from './settings.ts'
import type { Sound } from './sound.ts'
import { t } from './strings.ts'
import { useGame } from './useGame.ts'

interface Props {
  readonly options: StartOptions
  readonly settings: Settings
  readonly sound: Sound
}

const noop = () => undefined

export function App({ options, settings, sound }: Props) {
  const [ui, game] = useGame(options)
  const { event, seq } = ui
  const heard = useRef(seq)
  useEffect(() => {
    if (heard.current === seq) return
    heard.current = seq
    if (event?.kind === 'matched' && settings.sound) sound.click()
  }, [event, seq, settings.sound, sound])
  const left = liveTiles(ui.game).length
  const toastKey = event ? TOASTS[event.kind] : undefined
  return (
    <div
      className="app"
      data-testid="app-root"
      data-table={settings.table}
      onPointerDown={sound.unlock}
      onPointerUp={sound.unlock}
      onClick={sound.unlock}
    >
      <main className="main">
        <StatusBar layout={ui.game.layout} tilesLeft={left} pairs={pairsLeft(ui.game)} status={status(ui.game)} />
        <Board
          game={ui.game}
          event={event}
          seq={seq}
          highlightFree={settings.highlightFree}
          bigNumbers={settings.bigNumbers}
          onTap={game.tap}
        />
      </main>
      <ToolBar
        canHint={left > 0}
        canUndo={ui.game.history.length > 0}
        canShuffle={left >= 2}
        onMenu={noop}
        onHint={game.hint}
        onUndo={game.undo}
        onShuffle={game.shuffle}
      />
      {toastKey && <Toast key={seq} message={t(toastKey)} />}
    </div>
  )
}
