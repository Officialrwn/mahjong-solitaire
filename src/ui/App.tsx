import { useEffect, useReducer, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { liveTiles, pairsLeft, status } from '../core/game.ts'
import { useT } from '../i18n/index.ts'
import type { KeyValueStore, SavedGame } from '../storage.ts'
import { AppSheets, type SheetId } from './AppSheets.tsx'
import { Board } from './Board.tsx'
import { LAYOUT_TEXT } from './layoutText.ts'
import type { StartOptions } from './options.ts'
import { settingsReducer, type Settings } from './settings.ts'
import { StuckSheetView } from './sheets.tsx'
import type { Sound } from './sound.ts'
import { StatusBar } from './StatusBar.tsx'
import { Toast } from './Toast.tsx'
import { ToolBar } from './ToolBar.tsx'
import { MatchCards, useMatchCards } from './MatchCards.tsx'
import type { FamilySource } from './useFamily.ts'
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

/** The cards shown over the board: a family card, or a tile card that covers it until it starts to fade. */
interface Cards {
  readonly family: boolean
  readonly tile: boolean
  readonly tileCovers: boolean
}

/**
 * What covers the board: a sheet, the No moves left sheet or a card (which pause the clock, as a hidden
 * page does), and the win card once the last pair has gone and its card has closed. A tile card leaves
 * no quiet time behind: the tap after the one that skipped it plays.
 */
function useCover(ui: UiState, sheetOpen: boolean, cards: Cards, pause: (paused: boolean) => void) {
  const left = liveTiles(ui.game).length
  const settled = ui.leaving.length === 0
  const cardShown = cards.family || cards.tile
  const won = left === 0 && settled && !cardShown
  const stuck = !sheetOpen && settled && !cards.family && !cards.tileCovers ? ui.stuck : null
  const guarded = sheetOpen || stuck !== null || cards.family
  const covered = guarded || cards.tileCovers
  const hidden = usePageHidden()
  const paused = covered || hidden
  useEffect(() => pause(paused), [pause, paused])
  return { left, won, stuck, covered, quiet: useQuiet(guarded || won) && !covered }
}

export function App({ options, settings: initialSettings, sound, now, store, saved, fromUrl, family: source }: Props) {
  const t = useT()
  const [ui, game] = useGame(options, now, saved)
  const [settings, changeSettings] = useReducer(settingsReducer, initialSettings)
  const animations = settings.animations ?? !source.reduced()
  const cards = useMatchCards({ ...source, reduced: () => !animations }, ui, store, settings.language)
  const { fam } = cards
  useSaveGame(store, ui.game, ui.clock, now, !fromUrl && saved === null)
  useSaveSettings(store, settings)
  const [sheet, setSheet] = useState<SheetId | null>(null)
  useMatchClick(ui.event, ui.seq, settings.sound, sound)
  useLanguage(settings.language)
  const { left, won, stuck, covered, quiet } = useCover(ui, sheet !== null, cards.cover, game.pause)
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
      data-still={!animations || undefined}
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
          flown={cards.flown}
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
        animations={animations}
        onSettings={changeSettings}
        familyOn={source.on}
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
      <MatchCards cards={cards} bigNumbers={settings.bigNumbers} />
    </div>
  )
}
