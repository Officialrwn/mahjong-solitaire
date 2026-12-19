import { tap, type GameState } from './game.ts'

/** Taps each pair in order, failing loudly if any tap is not the expected select + match. */
export function replay(state: GameState, order: readonly (readonly [number, number])[]): GameState {
  let s = state
  for (const [a, b] of order) {
    const first = tap(s, a)
    if (first.result !== 'selected') throw new Error(`tap ${a}: ${first.result}`)
    const second = tap(first.state, b)
    if (second.result !== 'matched') throw new Error(`tap ${b}: ${second.result}`)
    s = second.state
  }
  return s
}
