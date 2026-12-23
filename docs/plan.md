# Implementation plan

Draft 2026-12-19, from the approved mockup `mockup/game-v1.html` and `docs/design.md`. iPhone only (Safari and Home Screen app). Waiting for approval (`mockup/plan-v1.html`).

## Stack
- React + TypeScript + Vite, react-i18next with `src/i18n/en.json` and `vi.json` (as in the spec).
- Vitest for the pure core; Playwright end-to-end on WebKit with the iPhone device profile (upright and sideways).
- vite-plugin-pwa (new dependency: it precaches the hashed build files so the game works offline; writing that service worker by hand is error-prone). Manifest, Apple touch icon, `apple-mobile-web-app` meta, standalone display.
- No backend. localStorage only.

## Structure
- `src/core/` pure, no DOM: `tiles.ts` (kinds, match groups, faces), `layouts.ts` (the boards as data), `levels.ts` and `levelTable.ts` (each level's board and seed), `progress.ts` (stars, the current level), `rules.ts` (isFree, free pairs), `deal.ts` (solvable deal and shuffle), `game.ts` (reducer: select, match, hint, undo, shuffle, restart, win/stuck).
- `src/ui/`: MapScreen, BoardScreen, Board, Tile (SVG faces), ToolBar, Sheet, Settings, WinCard, Toast, UpdateLine; `sound.ts` (WebAudio, unlocked on the first tap for iOS).
- `src/storage.ts`: versioned save of the game in progress, the stars per level and the settings.
- `src/updates.ts`: the service worker and new versions; `src/ui/notice.ts` is the notice's state machine.

## iPhone details
`touch-action: manipulation` (no double-tap zoom), no hover-only states, safe-area insets, `100dvh`, works upright and sideways, text never below 16 px, except on screens under 375 px wide: there the button words go down to 14 px and the status line with the timer on to 14.7 px (both at 320 px wide). The boards are stacks that fill the screen, so the smallest tiles (Hard) are about 54 px wide upright and 45 px sideways, where the board is drawn in two halves (`docs/design.md`, Boards).

## Phases (each: build, tests, review, merge)
1. **Setup:** `git init`, Vite React TS scaffold, lint, Vitest, Playwright WebKit iPhone. Verify: `npm test`, `npm run build`, empty e2e passes.
2. **Core:** tiles, layouts, free rule, deal, game reducer. Verify: unit tests for the free rule's edge cases (end tiles, the top tile), 1,000 deals per layout replayed to a win, shuffle stays winnable, undo restores exactly.
3. **Board:** rendering, sizing, selected/hint/blocked states, match animation, sound, status line. Verify: e2e plays a whole Easy game by tapping, upright and sideways; screenshots at 390 × 844 and 844 × 390.
4. **Menus and end states:** Menu, New game, Restart, Settings, win card, No moves left. Both languages. Verify: e2e per flow in English and Vietnamese.
5. **Save and offline:** resume after reload, settings kept, PWA offline. Verify: e2e reload mid-game; offline e2e; steps for you on your iPhone (add to Home Screen, airplane mode, play).
6. **Deploy:** to the chosen host, plus the GitHub PR. Mark the mockup built and live in RC Deck.
7. **Levels and the new-version notice** (approved `levels-v2.html`): the map, 50 levels and more, stars, and a notice before a new version restarts the game. Verify: the level table's shares and hashes in unit tests; e2e for a win, a replay, an old save, the map and the notice.

## Who builds
One Opus builder agent per phase in a worktree, each reviewed by a fresh Opus reviewer (core and board get two reviewers: brief and principles, and "how it breaks"). This session merges each reviewed phase into `main` and reports.

## Risks
- The stacked boards hide more tiles than the first ones, so Hard gets stuck a little more often in random play (68 against 60 in 100 games); Shuffle and Undo help.
- iOS Safari only plays sound after a tap, and Home Screen apps keep their own storage separate from Safari's.
- Offline install needs an HTTPS address that the player's iPhone can reach.
