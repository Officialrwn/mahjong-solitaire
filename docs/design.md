# Design reference

Locked 2026-12-19 from the approved `mockup/game-v1.html` (approved with the note "Will be played on iPhone only"). The review page around the boards and its "Try" bar are mockup-only and are not ported.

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
| `--sel` / `--sel-face` | `#1757d1` / `#fff0b0` | selected tile ring and face, chosen option |
| `--hint` | `#d97700` (pulses to `#ffd27a`) | hint ring |
| `--paper` / `--line` | `#fffcf2` / `#d9d1bd` | sheets and cards, dividers |
| `--primary` | `#1f6b52`, white text | the one primary button per sheet |

No dark theme: the three table colours replace it.

## Type
Be Vietnam Pro 500/700 (latin + vietnamese subsets, self-hosted woff2). Tile glyphs: a 17-glyph subset of Noto Serif TC 700 (`一二三四五六七八九萬東南西北中發`, ~3 KB), as `TileCJK`. Both OFL. Scale: 16 help text, 18 body/status, 20–21 option titles, 27 sheet titles, 32 win title.

## Tiles
SVG faces on a 60 × 80 viewBox (`faceArt` in the mockup is the reference). Corner index on numbered tiles, winds (E S W N / Đ N T B) and bonus tiles; "Large numbers" makes it 24 px bold with an ivory halo and shrinks the art to 82%. Tile 3:4; upper layers shift up-left by 10% of the tile width; the side is a 7% jade box-shadow; 2.5% gap. Sizing: the largest tile that fits the board, capped at 120 px.

## States
Selected: yellow face, 5 px blue ring, lifted 5 px. Hint: 5 px amber ring pulsing for 3.2 s. Blocked tap: shake 0.32 s and a toast saying why. Match: shrink to 82% and fade in 0.24 s, soft two-note click. Reduced motion: fade only. Disabled buttons 45% opacity.

## Sizes
Tool buttons ≥ 66 px tall (icon 26 + label 17 px), sheet buttons 62 px, setting rows ≥ 68 px, switches 60 × 36 with an On/Off word, segmented buttons 50 px.

## Components (mockup class → app component)
`.status` → StatusBar · `.board`/`.tile` → Board/Tile · `.tools`/`.tbtn` → ToolBar/ToolButton · `.scrim`/`.sheet` → Sheet (bottom sheet upright, centred dialog sideways) · `.opt` → LayoutOption · `.setrow`/`.sw`/`.seg` → SettingRow/Switch/Segmented · `.card`/`.rcpt` → WinCard · `.toast` → Toast.

## Layouts (iPhone only)
Upright: status on top, board, four buttons in a bottom bar (safe-area aware). Sideways (height < 560): buttons in a 128 px column on the right, status above the board.

## Copy rules and banned tells
Name the action ("Restart this game", "Undo last move"). Every string from `en.json` / `vi.json`. No gradients, glass, emoji, pill badges, confetti, em-dashes in UI strings, or greetings.
