import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { I18nextProvider } from 'react-i18next'
import { createI18n } from './i18n/index.ts'
import { App } from './ui/App.tsx'
import { blockPinchZoom } from './ui/noZoom.ts'
import { currentLevel } from './core/progress.ts'
import { browserStore, layoutAfterOldSave, loadGame, loadProgress, loadSettings, sessionStore, takeView } from './storage.ts'
import { loadFamily, warmFamily } from './familyLoader.ts'
import { launchWith } from './ui/launch.ts'
import { readOptions, readOverrides } from './ui/options.ts'
import { browserAudio, createSound, playClick } from './ui/sound.ts'
import { NO_UPDATES, serviceWorkerUpdates } from './updates.ts'
import './ui/styles/fonts.css'
import './ui/styles/tokens.css'
import './ui/styles/app.css'
import './ui/styles/tile.css'
import './ui/styles/sheet.css'
import './ui/styles/win-card.css'
import './ui/styles/map.css'
import './ui/styles/update-line.css'
import './ui/styles/controls.css'
import './ui/styles/family-card.css'
import './ui/styles/tile-card.css'
import './ui/styles/family-lists.css'

blockPinchZoom(document)
const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')
const options = readOptions(location.search)
const overrides = readOverrides(location.search)
const store = browserStore(window)
const session = sessionStore(window)
const noted = takeView(session)
const oldLayout = layoutAfterOldSave(store)
const launch = launchWith({
  fromUrl: overrides.game,
  saved: loadGame(store),
  oldSave: oldLayout !== null,
  noted,
  level: currentLevel(loadProgress(store)),
})
// Offline play and new versions; only a build has a service worker.
const updates =
  import.meta.env.PROD && 'serviceWorker' in navigator
    ? serviceWorkerUpdates(navigator.serviceWorker, import.meta.env.BASE_URL, () => location.reload())
    : NO_UPDATES
const savedSettings = loadSettings(store)
const settings = { ...savedSettings, language: overrides.language ?? savedSettings.language }
// The family folder next to the game (FAMILY_PATH at build time; without it the family feature is off and
// nothing is fetched). Loads in the background: the board never waits.
const familyOn = __FAMILY_PATH__ !== null
const familyFolder = `${import.meta.env.BASE_URL}${__FAMILY_PATH__ ?? ''}`
const net = (url: string, init?: RequestInit) => fetch(url, init)
const family = familyOn ? loadFamily(net, familyFolder, (w) => console.warn(w)) : Promise.resolve(null)
const cached = async (url: string) => (await caches.match(new URL(url, location.href).href)) !== undefined
void family.then((f) => {
  if (!f || !navigator.serviceWorker) return
  // The service worker keeps the photos for offline play: fetch those it lacks once it controls the page
  // (and family.json too on the first visit, read before it took over).
  const sw = navigator.serviceWorker
  if (sw.controller) void warmFamily(net, familyFolder, f, cached, false)
  else sw.addEventListener('controllerchange', () => void warmFamily(net, familyFolder, f, cached, true), { once: true })
})
const familySource = {
  on: familyOn,
  load: family,
  folder: familyFolder,
  rng: Math.random,
  reduced: () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
}
createRoot(root).render(
  <StrictMode>
    <I18nextProvider i18n={createI18n(settings.language)}>
      <App
        options={overrides.game ? options : { ...options, layout: oldLayout ?? options.layout }}
        settings={settings}
        sound={createSound(browserAudio, playClick)}
        now={Date.now}
        store={store}
        session={session}
        launch={launch}
        restarted={noted !== null}
        updates={updates}
        fromUrl={overrides.game}
        family={familySource}
      />
    </I18nextProvider>
  </StrictMode>,
)
