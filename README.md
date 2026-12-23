# Mahjong Solitaire

Single-player mahjong solitaire for the iPhone (Safari and Home Screen), in English and Vietnamese. A map of levels, each a fixed deal that gets harder, with up to three stars per win. No backend: the game in progress, the stars and the settings are saved in the browser's localStorage, and the app works offline once loaded.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server at http://127.0.0.1:5173 |
| `npm run build` | Type-check and build to `dist/` (with the service worker and web manifest) |
| `npm run preview` | Serve `dist/` at http://127.0.0.1:4173 |
| `npm test` | Unit tests (Vitest) |
| `npm run e2e` | End-to-end tests on Chromium with iPhone viewports (builds and previews first: the default build on port 4173, and a family-on build in `dist-family/` on 4174 for the family tests; the first run also builds the last release without the new-version notice from git into `dist-old/`) |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `node scripts/render-icons.mjs` | Render `public/icon.svg` to the PNG icons (after changing the SVG) |
| `node scripts/pick-levels.mjs` | Pick the deals of the levels again (see Levels; about 15 minutes) |
| `npm run family:check <folder>` | Check a family folder before uploading it (see Family cards) |

## Levels

The app opens on the map, or on the board of a game in progress. Fifty levels in five chapters of ten, one board per chapter (`docs/design.md`, Boards); after them 50 more deals at the hardest setting take turns. Winning a level opens the next one. A win earns one star for the cleared board, one when no shuffle was used (an undone one counts) and one for 3 hints or fewer; the best stars of each level are kept in localStorage under `mahjong.levels.v1`.

What makes a level hard is its deal. `scripts/pick-levels.mjs` plays 1,000 games with random moves on each candidate deal and takes one whose share of stuck games is close to the level's target. It writes `src/core/levelTable.ts` (board and seed, in the game) and `src/core/levelPins.json` (target, measured share and a hash of the faces, for the tests), and gives the same files every time. A change in the dealing code deals other levels: the tests then fail, and the script has to run again.

## Tile cards

Every match brings a short card of the matched tile: the two tiles fly together and pop into one large tile with its name under it, in the current language ("3 Bamboo" / "3 Trúc"; dragons, flowers and seasons show their own name with the group under it). It takes 1.65 s and the board plays again as soon as the card fades. A tap anywhere skips it, and that tap does nothing else. With animations off nothing flies: the card fades in and out in 1.2 s. **Settings → Animations** follows the device (iOS Settings → Accessibility → Motion → Reduce Motion) until the player taps it; after that the player's choice counts. When the family feature is on, family cards come instead (below).

## Base path

The build is served from the root of its domain (`base: '/'`). To serve it from a sub-path, such as a GitHub Pages project site at `https://<user>.github.io/<repo>/`, set `BASE_PATH` when building:

```sh
BASE_PATH=/<repo>/ npm run build
```

The manifest's `start_url` and `scope` are relative, and the service worker registers at the base path, so nothing else changes.

## Offline and updates

`vite-plugin-pwa` precaches the hashed build files, fonts and icons. The game looks for a new version at launch, when it comes back to the front and every 5 minutes while it is on screen. Old caches are removed. Serve `sw.js` without long-lived caching headers (`Cache-Control: no-cache`).

**What players see on each deployment:** one line in the place of the status line (on the map, of the header), "New version: restarts in 60 s", counting down. The board doesn't move. A tap on it opens a sheet with the full text, **Restart now** and **Later**; doing nothing restarts at zero. The game then goes on where it was. The countdown stands still while the page is in the background or another sheet is open. Later puts it off until the player leaves the won board, or to the next launch. Only a phone that has the game open shows the notice: otherwise the new version starts at the next launch, before the first tap (after a tap, that phone gets the notice too). It needs nothing from the server and no extra step when deploying.

Releases before the notice reload by themselves. `public/sw-handover.js`, part of the service worker, lets a new version take over at once on a phone that still runs one of those.

**If a release goes wrong, fix it forward** (or deploy the last good release that has the levels) instead of going back to one from before the levels. Such an old release doesn't know the new boards: it replaces a game in progress on them with a new one, and a level on The Table goes on without its level, so it earns no stars. The stars already won stay. It also has no notice, so the version after it starts only once the game has been closed and opened again, not on a reload.

## Publish on GitHub Pages

`.github/workflows/pages.yml` runs on every push to `main` (and from the Actions tab, **Run workflow**): `npm ci`, lint, typecheck, unit tests, a build, then it publishes `dist/` to GitHub Pages. The e2e tests are not run there (they need browsers and are timing-sensitive); run `npm run e2e` before pushing. The family feature stays off in this build (no `FAMILY_PATH`): GitHub Pages is public.

1. **Enable Pages:** in the repository, Settings → Pages → Build and deployment → Source: **GitHub Actions**. (Pages on a free account needs a public repository.)
2. **Push to `main`.** The site is at `https://<user>.github.io/<repo>/`. The workflow builds with `BASE_PATH=/<repo>/` by default; the service worker and the manifest work under that sub-path.
3. **Custom domain (optional):**
   1. At your DNS provider, add a `CNAME` record from e.g. `mahjong.example.com` to `<user>.github.io`.
   2. Settings → Pages → Custom domain: enter `mahjong.example.com` and save; once the DNS check passes, tick **Enforce HTTPS**.
   3. Settings → Secrets and variables → Actions → Variables: add `BASE_PATH` with the value `/`, then run the workflow again (Actions → Pages → Run workflow). The game is now served from the root of your domain.

   No `public/CNAME` file is needed: when Pages is published by a GitHub Actions workflow, the custom domain lives in the Pages settings and a `CNAME` file is ignored.

## Family cards

**Off unless the build sets `FAMILY_PATH`** (see The folder's name, below). Off, the game never asks for `family.json`, the service worker has no family route, Settings has no Family row, the win card has no "Today you matched", and every match brings a tile card. The GitHub Pages workflow never sets it.

With it on, every 5th pair matched, and the last pair, the two tiles fly into a card with a family member's photo, name and relation; the win card lists everyone shown in that game. The family takes turns: nobody comes back until everyone has been shown, across games. The family is set up by you, not on the phone: Settings → Family only lists it. Without a family folder the game plays without cards.

### The folder

Build with `FAMILY_PATH` set to the folder's name (`FAMILY_PATH=family/ npm run build`, also for `npm run dev`), and put that folder next to the game on your server (beside `index.html`), with `family.json` and the photos:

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

At most 50 people. A person with a bad `id` or `name` is left out; an unknown `relation`, or a grandchild without a valid `parent`, shows the name only. A missing or broken photo shows the first letter of the name. The browser console lists each problem (the player never sees them); `npm run family:check` lists them before you upload.

**Photos:** square JPEG, about 600 × 600 px at quality 80 (60 to 120 KB each), face in the middle with a little room above the head. Other shapes are cropped to the middle. 9 to 15 people come to about 1 to 1.5 MB, loaded once.

### Hosting and privacy

- **Keep it out of git.** `family/` and `public/family/` are in `.gitignore`; upload the folder to the server on its own. The build never contains it: `npm run build` stops with an error when `public/` holds a family folder (`public/family/`, the `FAMILY_PATH` folder or any folder with a `family.json`), so a test copy kept there for `npm run dev` cannot be shipped.
- **The folder's name** comes from `FAMILY_PATH` at build time (relative to the base path); setting it is what turns the family feature on. The photos are reachable by anyone who knows the address, so use a long random name, and serve the folder without directory listings:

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

`?layout=easy2|medium2|hard2|bridge|block|ring|valley`, `?seed=N` and `?board=stuck|noShuffle` start that game instead of the saved one, and don't replace the saved game until a move is made. Such a game has no level and no stars. `?lang=en|vi` sets the language for that visit.
