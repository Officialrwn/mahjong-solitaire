import { useEffect, useRef, useState } from 'react'
import { liveTiles, type GameState } from '../core/game.ts'
import { currentLevel, type Progress } from '../core/progress.ts'
import type { View } from '../storage.ts'
import type { SheetId } from './AppSheets.tsx'
import type { Launch } from './launch.ts'
import { focusHome } from './Sheet.tsx'
import type { GameControls } from './useGame.ts'

/** When the map, the board or a new game takes the place of what had focus, puts it on the Menu button. */
function useViewFocus(view: View, deal: GameState['initialFaces']) {
  const seen = useRef({ view, deal })
  useEffect(() => {
    const { current: before } = seen
    seen.current = { view, deal }
    const changed = before.view !== view || before.deal !== deal
    if (changed && document.activeElement === document.body) focusHome()
  }, [view, deal])
}

/** Which of the map and the board shows, with which sheet, and the ways between them. */
export function useViews(launch: Launch, game: GameState, progress: Progress, controls: Pick<GameControls, 'startLevel'>) {
  const [view, setView] = useState(launch.view)
  const [started, setStarted] = useState(launch.ready === null)
  const [sheet, setSheet] = useState<SheetId | null>(null)
  useViewFocus(view, game.initialFaces)
  const inProgress = started && liveTiles(game).length > 0
  const show = (next: View) => {
    setSheet(null)
    setView(next)
  }
  const start = (level: number) => {
    controls.startLevel(level)
    setStarted(true)
    show('board')
  }
  /** The game in progress goes on; any other level asks first when there is one. */
  const choose = (level: number) => {
    if (!inProgress) start(level)
    else if (game.level === level) show('board')
    else setSheet({ start: level })
  }
  return {
    view,
    started,
    sheet,
    setSheet,
    start,
    choose,
    toMap: () => show('map'),
    /** What the map's large button does: go on with the game in progress (null when it is no level), or the level to play. */
    next: inProgress ? game.level : currentLevel(progress),
    play: () => (inProgress ? show('board') : start(currentLevel(progress))),
  }
}
