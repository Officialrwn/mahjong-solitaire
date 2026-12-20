# Mahjong Solitaire

Single-player mahjong solitaire for the iPhone (Safari and Home Screen), in English and Vietnamese. No backend: the game in progress and the settings are saved in the browser's localStorage, and the app works offline once loaded.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server at http://127.0.0.1:5173 |
| `npm run build` | Type-check and build to `dist/` (with the service worker and web manifest) |
| `npm run preview` | Serve `dist/` at http://127.0.0.1:4173 |
| `npm test` | Unit tests (Vitest) |
| `npm run e2e` | End-to-end tests on Chromium with iPhone viewports (builds and previews first) |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `node scripts/render-icons.mjs` | Render `public/icon.svg` to the PNG icons (after changing the SVG) |

## Base path

The build is served from the root of its domain (`base: '/'`). To serve it from a sub-path, such as a GitHub Pages project site at `https://<user>.github.io/<repo>/`, set `BASE_PATH` when building:

```sh
BASE_PATH=/<repo>/ npm run build
```

The manifest's `start_url` and `scope` are relative, and the service worker registers at the base path, so nothing else changes.

## Offline and updates

`vite-plugin-pwa` precaches the hashed build files, fonts and icons. On each launch the browser checks for a new version; when one has installed it takes over and the page reloads once (the game is saved, so it resumes where it was). Old caches are removed. Serve `sw.js` without long-lived caching headers (`Cache-Control: no-cache`).

## Test hooks

`?layout=easy|medium|turtle`, `?seed=N` and `?board=stuck|noShuffle` start that game instead of the saved one, and don't replace the saved game until a move is made. `?lang=en|vi` sets the language for that visit.
