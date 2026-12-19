/**
 * English strings, keyed as in the mockup's string table. Values use i18next's {{name}}
 * placeholders so phase 4 can move them to en.json and swap `t` for react-i18next's.
 */
const EN = {
  menu: 'Menu', hint: 'Hint', undo: 'Undo', shuffle: 'Shuffle', newGame: 'New game', restart: 'Restart this game',
  settings: 'Settings', close: 'Close',
  left: '{{n}} tiles left', pairs: '{{n}} pairs to play', noPairs: 'No pairs to play',
  blocked: 'This tile is blocked. A free tile has nothing on top and an open left or right side.',
  nomatch: "Those two don't match. Tap the matching tile.",
  noHint: 'No pairs left to show.', undoEmpty: 'Nothing to undo yet.', shuffled: 'Tiles shuffled. This board can still be won.',
  win: 'You win!', winSub: 'The board is clear.', layout: 'Layout', matched: 'Pairs matched', hintsUsed: 'Hints used',
  undosUsed: 'Undos', time: 'Time', playAgain: 'Play again', chooseLayout: 'Choose a layout',
  stuck: 'No moves left', stuckBody: 'No free tiles match. Shuffle mixes the tiles that are left, and you can still win.',
  undoLast: 'Undo last move',
  pick: 'Choose a layout', start: 'Start', endNote: 'Your current game will end.', saved: 'Your game is saved on this device.',
  easy: 'Easy', medium: 'Medium', normal: 'Normal',
  easyD: '36 tiles · about 5 minutes', mediumD: '72 tiles · about 10 minutes', normalD: '144 tiles · Turtle · about 20 minutes',
  language: 'Language', sound: 'Sound', soundD: 'Soft click on a match', big: 'Large numbers',
  bigD: 'Big number in the corner of each tile', free: 'Highlight free tiles', freeD: 'Blocked tiles look darker',
  table: 'Table colour', green: 'Green', blue: 'Blue', light: 'Light', timer: 'Timer', timerD: 'Off by default',
  on: 'On', off: 'Off', done: 'Done',
  dots: 'Dots', bamboo: 'Bamboo', chars: 'Characters', winds: 'Winds', dragons: 'Dragons', flowers: 'Flowers', seasons: 'Seasons',
  wE: 'East', wS: 'South', wW: 'West', wN: 'North', rR: 'Red', rG: 'Green', rW: 'White',
  f1: 'Plum', f2: 'Orchid', f3: 'Chrysanthemum', f4: 'Bamboo', s1: 'Spring', s2: 'Summer', s3: 'Autumn', s4: 'Winter',
  windIdx: 'ESWN',
} as const

export type StringKey = keyof typeof EN

/** The text for `key`, with each {{name}} replaced by `vars[name]`. */
export function t(key: StringKey, vars: Readonly<Record<string, string | number>> = {}): string {
  return EN[key].replace(/\{\{(\w+)\}\}/g, (whole, name: string) => String(vars[name] ?? whole))
}

export const isStringKey = (key: string): key is StringKey => Object.hasOwn(EN, key)
