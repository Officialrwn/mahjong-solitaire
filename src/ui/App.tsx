import { useEffect, useReducer, useRef, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { liveTiles } from '../core/game.ts'
import { useT } from '../i18n/index.ts'
import { saveView, takeView, type KeyValueStore } from '../storage.ts'
import type { Updates } from '../updates.ts'
import { AppSheets, type SheetId } from './AppSheets.tsx'
import { BoardScreen } from './BoardScreen.tsx'
import type { Launch } from './launch.ts'
import { MapScreen } from './MapScreen.tsx'
import type { StartOptions } from './options.ts'
import { settingsReducer, type Settings } from './settings.ts'
import { StuckSheetView } from './sheets.tsx'
import type { Sound } from './sound.ts'
import { MatchCards, useMatchCards } from './MatchCards.tsx'
import type { FamilySource } from './useFamily.ts'
import { useGame } from './useGame.ts'
import type { UiState } from './gameReducer.ts'
import { useOpener } from './useOpener.ts'
import { usePageHidden } from './usePageHidden.ts'
import { TapShield } from './TapShield.tsx'
import { UpdateLine, UpdateNews, UpdateSheet } from './UpdateLine.tsx'
import { useProgress } from './useProgress.ts'
import { useQuiet, useQuietAfter } from './useQuiet.ts'
import { useSaveGame, useSaveSettings } from './useSave.ts'
import { useUpdateNotice } from './useUpdateNotice.ts'
import { useViews } from './useViews.ts'
import { WinCard } from './WinCard.tsx'

interface Props {
  readonly options: StartOptions
  readonly settings: Settings
  readonly sound: Sound
  /** Wall clock in ms, for the play timer. */
  readonly now: () => number
  /** Where the game and settings are saved. */
  readonly store: KeyValueStore
  /** Where the view is noted when the page restarts itself. */
  readonly session: KeyValueStore
  /** The game to open with, and whether on the map or its board. */
  readonly launch: Launch
  /** The page has just restarted itself for a new version. */
  readonly restarted: boolean
  readonly updates: Updates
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
 * What covers the screen: a sheet, the No moves left sheet or a card (which pause the clock, as a hidden page
 * and the map do), and the win card once the last pair has gone and its card has closed. A tile card leaves no
 * quiet time behind: the tap after the one that skipped it plays.
 */
function useCover(ui: UiState, onBoard: boolean, sheetOpen: boolean, cards: Cards, pause: (paused: boolean) => void) {
  const settled = ui.leaving.length === 0
  const cardShown = cards.family || cards.tile
  const won = onBoard && liveTiles(ui.game).length === 0 && settled && !cardShown
  const stuck = onBoard && !sheetOpen && settled && !cards.family && !cards.tileCovers ? ui.stuck : null
  const guarded = sheetOpen || stuck !== null || cards.family
  const covered = guarded || cards.tileCovers
  const hidden = usePageHidden()
  const paused = covered || hidden || !onBoard
  useEffect(() => pause(paused), [pause, paused])
  return { won, stuck, guarded, covered, hidden, animating: !settled || cardShown, quiet: useQuiet(guarded || won) && !covered }
}

export function App({ options, settings: initialSettings, sound, now, store, session, launch, restarted, updates, fromUrl, family: source }: Props) {
  const t = useT()
  const [ui, game] = useGame(options, now, launch)
  const [settings, changeSettings] = useReducer(settingsReducer, initialSettings)
  const animations = settings.animations ?? !source.reduced()
  const cards = useMatchCards({ ...source, reduced: () => !animations }, ui, store, settings.language)
  const saveNow = useSaveGame(store, ui.game, ui.clock, now, launch.saved ? 'saved' : fromUrl || launch.ready !== null ? 'none' : 'new')
  useSaveSettings(store, settings)
  const progress = useProgress(store, ui.game)
  const views = useViews(launch, ui.game, progress, game)
  const { view, sheet, setSheet } = views
  useMatchClick(ui.event, ui.seq, settings.sound, sound)
  useLanguage(settings.language)
  const { won, stuck, guarded, covered, hidden, animating, quiet } = useCover(ui, view === 'board', sheet !== null, cards.cover, game.pause)
  const save = () => (!views.started || (!store.memory && saveNow())) && saveView(session, view)
  const { notice, send } = useUpdateNotice({ updates, restarted, hidden, covered: guarded && sheet !== 'update', animating, save, forget: () => takeView(session) })
  const moved = useQuietAfter(view)
  if (sheet === 'update' && !notice.bar) setSheet(null)
  const remember = useOpener(sheet !== null)
  const open = (id: SheetId) => (e: MouseEvent<HTMLButtonElement>) => {
    remember(e)
    setSheet(id)
  }
  const toMap = () => {
    if (won) send({ type: 'gameOver' })
    views.toMap()
  }
  const restart = () => {
    game.restart()
    setSheet(null)
  }
  const line = notice.bar && <UpdateLine left={notice.left} onOpen={open('update')} />
  const inert = covered || notice.phase === 'switching'
  const clock = settings.timer ? ui.clock : null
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
      {view === 'map' ? (
        <MapScreen
          progress={progress}
          inert={inert}
          quiet={moved}
          playLabel={views.next === null ? t('continueGame') : t('playLevel', { n: views.next })}
          onPlay={views.play}
          onLevel={views.choose}
          onMenu={open('menu')}
        >
          {line}
        </MapScreen>
      ) : (
        <BoardScreen ui={ui} controls={game} settings={settings} clock={clock} now={now} inert={inert} quiet={quiet || moved} flown={cards.flown} onMenu={open('menu')} notice={line}>
          {won && (
            <WinCard
              game={ui.game}
              progress={progress}
              clock={clock}
              now={now}
              met={cards.fam.met}
              onNext={(level) => {
                send({ type: 'gameOver' })
                views.start(level)
              }}
              onMap={toMap}
            />
          )}
        </BoardScreen>
      )}
      <AppSheets
        sheet={sheet}
        onSheet={setSheet}
        settings={settings}
        animations={animations}
        onSettings={changeSettings}
        familyOn={source.on}
        people={cards.fam.people}
        game={view === 'board' ? { onMap: toMap, onRestart: restart } : null}
        onStart={views.start}
        update={<UpdateSheet left={notice.left} send={send} onClose={() => setSheet(null)} />}
      />
      {stuck && (
        <StuckSheetView kind={stuck} canUndo={ui.game.history.length > 0} onShuffle={game.shuffle} onUndo={game.undo} onRestart={game.restart} onMap={toMap} />
      )}
      <MatchCards cards={cards} bigNumbers={settings.bigNumbers} />
      <UpdateNews shown={notice.bar} />
      <TapShield screen={JSON.stringify([view, sheet, stuck, won])} />
    </div>
  )
}
