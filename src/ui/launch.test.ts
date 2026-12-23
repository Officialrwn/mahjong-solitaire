import { expect, it } from 'vitest'
import { createGame } from '../core/game.ts'
import { levelGame } from '../core/levels.ts'
import { replay } from '../core/testHelpers.ts'
import { launchWith } from './launch.ts'

const none = { fromUrl: false, saved: null, oldSave: false, noted: null, level: 4 } as const
const playing = { game: levelGame(2), elapsedMs: 0 }
const won = { game: replay(createGame('easy2', [0, 4].map((x) => ({ x, y: 0, layer: 0 })), ['d1', 'd1']), [[0, 1]]), elapsedMs: 0 }

it('opens a game in progress on its board, else the map', () => {
  expect(launchWith({ ...none, saved: playing })).toEqual({ saved: playing, ready: null, view: 'board' })
  expect(launchWith({ ...none, saved: won }).view).toBe('map')
  expect(launchWith(none)).toEqual({ saved: null, ready: 4, view: 'map' })
  expect(launchWith({ ...none, oldSave: true })).toEqual({ saved: null, ready: null, view: 'board' })
})

it('a test address wins over the saved game', () => {
  expect(launchWith({ ...none, fromUrl: true, saved: playing, noted: 'map' })).toEqual({ saved: null, ready: null, view: 'board' })
})

it('after a restart shows what was on screen, but never a board without a game', () => {
  expect(launchWith({ ...none, saved: playing, noted: 'map' }).view).toBe('map')
  expect(launchWith({ ...none, saved: won, noted: 'board' }).view).toBe('board')
  expect(launchWith({ ...none, noted: 'board' }).view).toBe('map')
})
