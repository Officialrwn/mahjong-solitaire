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
| `npm run family:check <folder>` | Check a family folder before uploading it (see Family cards) |

## Base path

The build is served from the root of its domain (`base: '/'`). To serve it from a sub-path, such as a GitHub Pages project site at `https://<user>.github.io/<repo>/`, set `BASE_PATH` when building:

```sh
BASE_PATH=/<repo>/ npm run build
```

The manifest's `start_url` and `scope` are relative, and the service worker registers at the base path, so nothing else changes.

## Offline and updates

`vite-plugin-pwa` precaches the hashed build files, fonts and icons. On each launch the browser checks for a new version; when one has installed it takes over and the page reloads once (the game is saved, so it resumes where it was). Old caches are removed. Serve `sw.js` without long-lived caching headers (`Cache-Control: no-cache`).

## Family cards

Every 5th pair matched, and the last pair, the two tiles fly into a card with a family member's photo, name and relation; the win card lists everyone shown in that game. The family takes turns: nobody comes back until everyone has been shown, across games. The family is set up by you, not on the phone: Settings → Family only lists it. Without a family folder the game plays as before, with no cards.

### The folder

Put a `family` folder next to the game on your server (beside `index.html`), with `family.json` and the photos:

```
family/
  family.json
  minh.jpg  lan.jpg  bao.jpg ...
```

```json
{
  "version": 1,
  "people": [
    { "id": "minh", "name": "Minh", "relation": "son", "photo": "minh.jpg" },
    { "id": "lan", "name": "Lan", "relation": "daughter", "photo": "lan.jpg" },
    { "id": "bao", "name": "Bảo", "relation": "grandson", "parent": "minh", "photo": "bao.jpg" },
    { "id": "an", "name": "An", "relation": "granddaughter", "parent": "lan", "photo": "an.jpg" },
    { "id": "hoa", "name": "Hoa", "relation": "daughter-in-law", "partner": "minh", "photo": "hoa.jpg" },
    { "id": "co-ba", "name": "Cô Ba", "relation": "other", "label": { "en": "Your niece", "vi": "Cháu gái" }, "photo": "coba.jpg" }
  ]
}
```

| Field | |
|---|---|
| `id` | Short and unique: letters, digits, `-` or `_` (up to 40). Used by `parent` and `partner`, and to remember whose turn it is. |
| `name` | Shown as written (Vietnamese accents are fine), up to 40 characters. |
| `relation` | `son`, `daughter`, `grandson`, `granddaughter`, `son-in-law`, `daughter-in-law` or `other`. |
| `parent` | Grandchildren only: the `id` of a son or daughter. It gives "Minh's son" and nội (a son's child) or ngoại (a daughter's child). |
| `partner` | In-laws, optional: the `id` of a son or daughter, for "(Minh's wife)" / "(vợ của Minh)". |
| `label` | `other` only: the line in each language, `{ "en": "…", "vi": "…" }`. |
| `photo` | Optional: an image file name in the same folder (`.jpg`, `.png`, `.webp`, `.gif`, `.avif`), no sub-folders. |

At most 50 people. A person with a bad `id` or `name` is left out; an unknown `relation`, or a grandchild without a valid `parent`, shows the name only. A missing or broken photo shows the first letter of the name. The browser console lists each problem (she never sees them); `npm run family:check` lists them before you upload.

**Photos:** square JPEG, about 600 × 600 px at quality 80 (60 to 120 KB each), face in the middle with a little room above the head. Other shapes are cropped to the middle. 9 to 15 people come to about 1 to 1.5 MB, loaded once.

### Hosting and privacy

- **Keep it out of git.** `family/` and `public/family/` are in `.gitignore`; upload the folder to the server on its own. The build never contains it: `npm run build` stops with an error when `public/` holds a family folder (`public/family/`, the `FAMILY_PATH` folder or any folder with a `family.json`), so a test copy kept there for `npm run dev` cannot be shipped.
- **The folder's name** comes from `FAMILY_PATH` at build time (default `family/`, relative to the base path). The photos are reachable by anyone who knows the address, so use a long random name, and serve the folder without directory listings:

  ```sh
  FAMILY_PATH=family-8f3k2q9x7v/ npm run build
  ```

- **Offline:** after the first visit the service worker keeps `family.json` and every photo, so the cards work offline. Each launch reads `family.json` once; photos already kept are not downloaded again. A changed `family.json` shows on the next launch; a changed photo with the same file name only within a week, so give a new photo a new file name to show it at once.
- Serve `family.json` without long-lived caching headers (`Cache-Control: no-cache`), like `sw.js`.

### Check before uploading

```sh
npm run family:check path/to/family
```

It reads `family.json` the way the game does and checks the ids, parents, partners and that every photo is there (names must match exactly, including upper and lower case). It warns about photos over 200 KB or not square. Exit code 1 when something must be fixed.

## Test hooks

`?layout=easy|medium|turtle`, `?seed=N` and `?board=stuck|noShuffle` start that game instead of the saved one, and don't replace the saved game until a move is made. `?lang=en|vi` sets the language for that visit.
