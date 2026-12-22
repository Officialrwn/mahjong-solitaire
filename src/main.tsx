import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { I18nextProvider } from 'react-i18next'
import { registerSW } from 'virtual:pwa-register'
import { createI18n } from './i18n/index.ts'
import { App } from './ui/App.tsx'
import { blockPinchZoom } from './ui/noZoom.ts'
import { browserStore, layoutAfterOldSave, loadGame, loadSettings } from './storage.ts'
import { loadFamily, warmFamily } from './familyLoader.ts'
import { readOptions, readOverrides } from './ui/options.ts'
import { browserAudio, createSound, playClick } from './ui/sound.ts'
import './ui/styles/fonts.css'
import './ui/styles/tokens.css'
import './ui/styles/app.css'
import './ui/styles/tile.css'
import './ui/styles/sheet.css'
import './ui/styles/controls.css'
import './ui/styles/family-card.css'
import './ui/styles/tile-card.css'
import './ui/styles/family-lists.css'

// Offline: a new version installs in the background at launch and reloads the page once it takes over
// (the game is saved on every move and on pagehide, so the reload resumes it).
registerSW({ immediate: true })
blockPinchZoom(document)
const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')
const options = readOptions(location.search)
const overrides = readOverrides(location.search)
const store = browserStore(window)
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
        options={overrides.game ? options : { ...options, layout: layoutAfterOldSave(store) ?? options.layout }}
        settings={settings}
        sound={createSound(browserAudio, playClick)}
        now={Date.now}
        store={store}
        saved={overrides.game ? null : loadGame(store)}
        fromUrl={overrides.game}
        family={familySource}
      />
    </I18nextProvider>
  </StrictMode>,
)
