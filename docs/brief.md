# Mahjong Solitaire: brief

From the user's spec, 2026-12-19. Personal use, for older players.

- **What:** single-player mahjong solitaire in the browser, no backend, phones and tablets, English and Vietnamese.
- **Rules:** a tile is free when nothing is on top and its left or right side is open; tap two free matching tiles to remove them; any flower matches any flower, any season any season. Win: clear the board. Stuck: no free pair, offer Shuffle.
- **Layouts:** Easy 36, Medium 72, Normal 144 (Turtle). Every deal is winnable (dealt by removing pairs of free positions from the full board).
- **Helpers:** Hint, unlimited Undo, Shuffle (stays winnable), New game, Restart. No penalties, timer off by default.
- **Older players:** large tiles, high contrast, optional large numerals, tap only (no drag), clear selected state, big labelled buttons, soft toggleable sound, short match animation.
- **Saved:** game in progress and settings in localStorage.
- **Later:** memory match, Klondike, easy sudoku, word search, jigsaw, spot the difference.

## Mockup
`mockup/game-v1.html` (built from `mockup/src/game-v1.template.html` with `python3 mockup/src/build.py game-v1`, which inlines Be Vietnam Pro and a 17-glyph subset of Noto Serif TC). Playable; `?play=easy|medium|normal`, `&lang=vi`, `&big=1`.

Direction: a real tile set on a card table. Ivory tiles, jade sides, red/green/blue suits, felt as the only large colour; buttons look like tiles. Banned: gradients, glass, emoji, pill badges, confetti.

## Open choices (point 8 of the mockup)
Stack React + TS + Vite + react-i18next (recommended) or one HTML file; installable offline PWA; hosting on the apps server or GitHub Pages; phones default to Medium; "Highlight free tiles" on by default; no dark theme.
