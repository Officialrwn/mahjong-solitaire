import { useEffect, useReducer, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { liveTiles, pairsLeft, status } from '../core/game.ts'
import { useT } from '../i18n/index.ts'
import type { KeyValueStore, SavedGame } from '../storage.ts'
import { AppSheets, type SheetId } from './AppSheets.tsx'
import { Board } from './Board.tsx'
import { FamilyCard } from './FamilyCard.tsx'
import { LAYOUT_TEXT } from './layoutText.ts'
import type { StartOptions } from './options.ts'
import { settingsReducer, type Settings } from './settings.ts'
import { StuckSheetView } from './sheets.tsx'
import type { Sound } from './sound.ts'
import { StatusBar } from './StatusBar.tsx'
import { Toast } from './Toast.tsx'
import { ToolBar } from './ToolBar.tsx'
import { useFamily, type FamilySource } from './useFamily.ts'
import { useGame } from './useGame.ts'
import type { UiState } from './gameReducer.ts'
import { useOpener } from './useOpener.ts'
import { usePageHidden } from './usePageHidden.ts'
import { useQuiet } from './useQuiet.ts'
import { useSaveGame, useSaveSettings } from './useSave.ts'
import { WinCard } from './WinCard.tsx'

interface Props {
  readonly options: StartOptions
  readonly settings: Settings
  readonly sound: Sound
  /** Wall clock in ms, for the play timer. */
  readonly now: () => number
  /** Where the game and settings are saved. */
  readonly store: KeyValueStore
  /** The saved game to resume, or null to deal from `options`. */
  readonly saved: SavedGame | null
  /** The game comes from a test address (`?layout=`, `?seed=`, `?board=`): not saved until a move. */
  readonly fromUrl: boolean
  readonly family: FamilySource
}

/** Plays the match click once per matched event, when sound is on. */
function useMatchClick(event: { kind: string } | null, seq: number, on: boolean, sound: Sound) {
  const heard = useRef(seq)
  useEffect(() => {
    if (heard.current === seq) return
    heard.current = seq
    if (event?.kind === 'matched' && on) sound.click()
  }, [event, seq, on, sound])
}

/** Keeps i18next and `<html lang>` on the chosen language. */
function useLanguage(language: Settings['language']) {
  const { i18n } = useTranslation()
  useEffect(() => {
    void i18n.changeLanguage(language)
    document.documentElement.lang = language
  }, [i18n, language])
}

/**
 * What covers the board: a sheet, the No moves left sheet or a family card (which pause the clock, as a
 * hidden page does), and the win card once the last pair has gone and its card has closed.
 */
function useCover(ui: UiState, sheetOpen: boolean, cardShown: boolean, pause: (paused: boolean) => void) {
  const left = liveTiles(ui.game).length
  const settled = ui.leaving.length === 0
  const won = left === 0 && settled && !cardShown
  const stuck = !sheetOpen && settled && !cardShown ? ui.stuck : null
  const covered = sheetOpen || stuck !== null || cardShown
  const hidden = usePageHidden()
  const paused = covered || hidden
  useEffect(() => pause(paused), [pause, paused])
  return { left, won, stuck, covered, quiet: useQuiet(covered || won) }
}

export function App({ options, settings: initialSettings, sound, now, store, saved, fromUrl, family: source }: Props) {
  const t = useT()
  const [ui, game] = useGame(options, now, saved)
  const [settings, changeSettings] = useReducer(settingsReducer, initialSettings)
  const fam = useFamily(source, ui, store, settings.language)
  const { card } = fam
  useSaveGame(store, ui.game, ui.clock, now, !fromUrl && saved === null)
  useSaveSettings(store, settings)
  const [sheet, setSheet] = useState<SheetId | null>(null)
  useMatchClick(ui.event, ui.seq, settings.sound, sound)
  useLanguage(settings.language)
  const { left, won, stuck, covered, quiet } = useCover(ui, sheet !== null, card !== null, game.pause)
  const clock = settings.timer ? ui.clock : null
  const remember = useOpener(sheet !== null)
  const close = () => setSheet(null)
  const restart = () => {
    game.restart()
    close()
  }
  return (
    <div
      className="app"
      data-testid="app-root"
      data-table={settings.table}
      onPointerDown={sound.unlock}
      onPointerUp={sound.unlock}
      onClick={sound.unlock}
    >
      <main className={quiet ? 'main quiet' : 'main'} inert={covered}>
        <StatusBar layout={ui.game.layout} tilesLeft={left} pairs={pairsLeft(ui.game)} status={status(ui.game)} clock={clock} now={now} />
        <Board
          game={ui.game}
          event={ui.event}
          seq={ui.seq}
          leaving={ui.leaving.flatMap((l) => l.ids)}
          flown={card && !card.reduced ? card.ids : []}
          highlightFree={settings.highlightFree}
          bigNumbers={settings.bigNumbers}
          onTap={game.tap}
        >
          {won && (
            <WinCard
              layoutName={LAYOUT_TEXT[ui.game.layout].name}
              tiles={ui.game.tiles.length}
              hintsUsed={ui.game.hintsUsed}
              undosUsed={ui.game.undosUsed}
              clock={clock}
              now={now}
              met={fam.met}
              onAgain={() => game.newGame(ui.game.layout)}
              onChoose={(e) => {
                remember(e)
                setSheet('newGame')
              }}
            />
          )}
        </Board>
      </main>
      <ToolBar
        inert={covered}
        canHint={left > 0}
        canUndo={ui.game.history.length > 0}
        canShuffle={left >= 2}
        onMenu={(e) => {
          remember(e)
          setSheet('menu')
        }}
        onHint={game.hint}
        onUndo={game.undo}
        onShuffle={game.shuffle}
      />
      {ui.toast && <Toast key={ui.toast.seq} message={t(ui.toast.key)} />}
          <AppSheets
        sheet={sheet}
        onSheet={setSheet}
        layout={ui.game.layout}
        inProgress={left > 0}
        settings={settings}
        onSettings={changeSettings}
        people={fam.people}
        onNewGame={(layout) => {
          game.newGame(layout)
          close()
        }}
        onRestart={restart}
      />
      {stuck && (
        <StuckSheetView
          kind={stuck}
          canUndo={ui.game.history.length > 0}
          onShuffle={game.shuffle}
          onUndo={game.undo}
          onRestart={game.restart}
          onNewGame={() => setSheet('newGame')}
        />
      )}
      {card && <FamilyCard key={card.seq} face={card.face} ids={card.ids} reduced={card.reduced} onClosed={fam.close} />}
    </div>
  )
}
