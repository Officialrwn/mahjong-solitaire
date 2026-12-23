# Design reference

Locked 2026-12-19 from the approved `mockup/game-v1.html` (approved with the note "Will be played on iPhone only"). Boards, bars and sizes changed with the approved `mockup/bigger-tiles-v1.html`; the levels, map and win card come from the approved `levels-v2.html`. The review page around the boards and its "Try" bar are mockup-only and are not ported.

Direction: a real tile set on a card table. Ivory tiles with ink symbols and jade sides, suits in traditional red, green and blue, felt as the only large colour. Buttons look like tiles.

## Tokens

| Token | Value | Use |
|---|---|---|
| `--felt` | `#1f5a45` (blue `#1d4a6b`, light `#e6e0cf`) | table background |
| `--bar` | `#173f31` (blue `#153651`, light `#d3ccb7`) | button bar |
| `--felt-ink` | `#f6f2e6` (light table `#1b1a17`) | status text on the table |
| `--face` / `--face-blk` | `#fffcf2` / `#e2d9c3` | tile face, blocked tile face |
| `--side` / `--side-dark` | `#2f8a6c` / `#1a4f3e` | tile thickness, button bottom edge |
| `--edge` | `#8f8670` | tile and button border |
| `--ink` / `--ink-2` | `#1b1a17` / `#4a463c` | text, secondary text |
| `--red` `--green` `--blue` | `#c0262d` `#1e7a3c` `#1f4e99` | suit colours |
| `--sel` / `--sel-face` | `#1757d1` / `#fff0b0` | selected tile ring and face, the current level on the map |
| `--hint` | `#d97700` (pulses to `#ffd27a`) | hint ring |
| `--paper` / `--line` | `#fffcf2` / `#d9d1bd` | sheets and cards, dividers |
| `--primary` | `#1f6b52`, white text | the one primary button per sheet |

No dark theme: the three table colours replace it.

## Type
Be Vietnam Pro 500/700 (latin + vietnamese subsets, self-hosted woff2). Tile glyphs: a 17-glyph subset of Noto Serif TC 700 (`一二三四五六七八九萬東南西北中發`, ~3 KB), as `TileCJK`. Both OFL. Scale: 16 help text, 17 status and tool buttons (the buttons shrink below 387 px wide, down to 14; the status line only with the timer on and below 367 px wide, down to 14.7, so it stays on one line), 18 body, 20 sheet buttons and setting names, 27 sheet titles, 32 win title.

## Tiles
SVG faces on a 60 × 80 viewBox (`faceArt` in the mockup is the reference). Corner index on numbered tiles, winds (E S W N / Đ N T B) and bonus tiles; "Large numbers" makes it 24 px bold with an ivory halo and shrinks the art to 82%. Tile 3:4; upper layers shift up-left by 10% of the tile width; the side is a 7% jade box-shadow; 2.5% gap. Sizing: the largest tile that fits the board with 6 px free around it, capped at 120 px.

## States
Selected: yellow face, 5 px blue ring, lifted 5 px. Hint: 5 px amber ring pulsing for 3.2 s. Blocked tap: shake 0.32 s and a toast saying why. A tap on the side of a stack, the jade side included, counts for its top tile. Match: shrink to 82% and fade in 0.24 s, soft two-note click. Reduced motion: fade only. Disabled buttons 45% opacity. After a view or sheet changes, a tap that goes on in the same spot (a double tap) is ignored until it pauses for half a second; taps elsewhere, the keyboard and tiles are not held up.

## Sizes
Tool buttons 44 px tall upright and as tall as the column allows sideways, words only (label 17 px), sheet buttons 62 px, setting rows ≥ 68 px, switches 60 × 36 with an On/Off word, segmented buttons 50 px.

## Map
Levels on a winding path from the bottom up, on the table: tiles of 56 px (the current one 72 px, yellow face, blue ring), 94 px apart, the path in the bar colour and sand (`#d8c48a`) up to the current level. Finished levels show their stars, locked ones are grey, every fifth has a red side and "Hard" under it. A line and a heading start each chapter. Header: the current board's name and the stars so far. Footer: Play level N and Menu; sideways they stand in a 136 px column on the right. Stars are gold (`#f2b91e`, edge `#7a5200`), or an outline when not earned.

## New-version notice
One line on paper colour, 16 px bold and underlined with a chevron, lying over the status line (on the map, over the header), so the board keeps its size and place. Its tap area is 44 px high and reaches under the tiles, never over them. A tap opens a sheet with the full text, Restart now, Later and Close.

## Components (mockup class → app component)
`.status` → StatusBar · `.board`/`.tile` → Board/Tile · `.tools`/`.tbtn` → ToolBar/ToolButton · `.scrim`/`.sheet` → Sheet (bottom sheet upright, centred dialog sideways) · `.setrow`/`.sw`/`.seg` → SettingRow/Switch/Segmented · `.card` → WinCard, with `.rcpt` → Receipt (no level) or `.why`/`.next` → LevelResult · `.node`/`.trail` → MapScreen · `.update` → UpdateLine · `.toast` → Toast.

## Layouts (iPhone only)
Upright: a 28 px status line on top, board, four buttons in a 58 px bottom bar (safe-area aware). Sideways (height < 560): buttons in a 104 px column on the right, status above the board. The status line shows the level, the tiles left, the pairs to play and the timer; the board's name is only read out by screen readers.

## Boards
Each digit is the height of the stack on that spot; tiles sit exactly on top of each other.

| Row | Easy (36) | Medium (72) | Hard (144, called Normal in the app) |
|---|---|---|---|
| 1 | 1221 | 12321 | 234432 |
| 2 | 1331 | 23332 | 234432 |
| 3 | 1331 | 23432 | 345543 |
| 4 | 1331 | 23432 | 345543 |
| 5 | 1221 | 23332 | 345543 |
| 6 | | 12321 | 234432 |
| 7 | | | 234432 |

The boards of the levels, all 144 tiles on 6 × 7 stacks, so no tile is smaller than on Hard. Easy and Medium are no longer offered; a saved game on them can be finished.

| Row | The Table (`hard2`, 1–10) | The Bridge (11–20) | The Block (21–30) | The Ring (31–40) | The Valley (41–50) |
|---|---|---|---|---|---|
| 1 | 234432 | 345543 | 343343 | 444444 | 543345 |
| 2 | 234432 | 234432 | 343343 | 433334 | 543345 |
| 3 | 345543 | 234432 | 343343 | 433334 | 422224 |
| 4 | 345543 | 345543 | 444444 | 422224 | 422224 |
| 5 | 345543 | 234432 | 343343 | 433334 | 422224 |
| 6 | 234432 | 234432 | 343343 | 433334 | 543345 |
| 7 | 234432 | 345543 | 343343 | 444444 | 543345 |

Sideways the same board is drawn in two halves, half a tile apart: the top rows left, the bottom rows right (the odd row goes left). Only the drawing changes, so the phone can be turned at any moment.

Drawn tile sizes in px:

| Screen | Easy | Medium | Hard |
|---|---|---|---|
| Safari 393 × 659 | 77 × 104 | 64 × 86 | 54 × 73 |
| Home Screen 393 × 852 | 85 × 115 | 67 × 91 | 56 × 76 |
| Small 375 × 553 | 62 × 84 | 52 × 70 | 44 × 60 |
| Sideways 734 × 340 | 67 × 90 | 54 × 73 | 45 × 61 |

A saved game is checked against its board, so a board that changes gets a new id. Today's ids are `easy2`, `medium2`, `hard2`, `bridge`, `block`, `ring` and `valley`; a game saved on `easy`, `medium` or `turtle` starts a new game of the same difficulty.

## Copy rules and banned tells
Name the action ("Restart this game", "Undo last move"). Every string from `en.json` / `vi.json`. No gradients, glass, emoji, pill badges, confetti, em-dashes in UI strings, or greetings.
