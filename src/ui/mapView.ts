import { CHAPTER, chapterOf, isHard, type Chapter } from '../core/levels.ts'
import { currentLevel, levelsShown, type Progress } from '../core/progress.ts'

/** The path's own width in px; it is centred on the screen, and fits from 320 px wide. */
export const PATH_WIDTH = 300
/** From one level up to the next, and what a chapter's heading adds. */
const STEP = 94
const HEADING = 74
/** Space above the last level and below the first. */
const EDGE = 60
const TOP = 120
/** How far the path swings to each side, and how many levels half a swing takes. */
const SWING = 112
const HALF_SWING = 3.2

export type NodeState = 'finished' | 'now' | 'locked'

export interface MapNode {
  readonly level: number
  /** Its middle: px from the path's left edge and from the map's top. */
  readonly x: number
  readonly y: number
  readonly state: NodeState
  /** Its best stars; 0 when it isn't finished. */
  readonly stars: number
  readonly hard: boolean
}

export interface MapChapter extends Chapter {
  /** The top of its heading, just below its first level. */
  readonly y: number
}

export interface MapView {
  readonly height: number
  /** Level 1 first; it is drawn at the bottom. */
  readonly nodes: readonly MapNode[]
  readonly chapters: readonly MapChapter[]
  /** SVG paths: the whole trail, and the part up to the current level. */
  readonly trail: string
  readonly walked: string
}

const curve = (a: MapNode, b: MapNode): string => {
  const middle = (a.y + b.y) / 2
  return `C${a.x} ${middle} ${b.x} ${middle} ${b.x} ${b.y}`
}

const pathOf = (nodes: readonly MapNode[]): string =>
  nodes.map((node, i) => {
    const before = nodes[i - 1]
    return before ? curve(before, node) : `M${node.x} ${node.y}`
  }).join('')

/** The map of levels: where each level sits on the winding path, and what it shows. */
export function mapView(progress: Progress): MapView {
  const count = levelsShown(progress)
  const current = currentLevel(progress)
  const height = TOP + (count - 1) * STEP + (count / CHAPTER) * HEADING
  const yOf = (level: number) => height - EDGE - HEADING / 2 - (level - 1) * STEP - Math.floor((level - 1) / CHAPTER) * HEADING
  const nodes = Array.from({ length: count }, (_, i): MapNode => {
    const level = i + 1
    return {
      level,
      x: Math.round(PATH_WIDTH / 2 + Math.sin((i * Math.PI) / HALF_SWING) * SWING),
      y: yOf(level),
      state: level === current ? 'now' : level < current ? 'finished' : 'locked',
      stars: progress.get(level) ?? 0,
      hard: isHard(level),
    }
  })
  const chapters = Array.from({ length: count / CHAPTER }, (_, i): MapChapter => {
    const chapter = chapterOf(i * CHAPTER + 1)
    return { ...chapter, y: yOf(chapter.from) + EDGE }
  })
  return { height, nodes, chapters, trail: pathOf(nodes), walked: pathOf(nodes.slice(0, current)) }
}
