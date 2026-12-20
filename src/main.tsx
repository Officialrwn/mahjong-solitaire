import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { I18nextProvider } from 'react-i18next'
import { registerSW } from 'virtual:pwa-register'
import { createI18n } from './i18n/index.ts'
import { App } from './ui/App.tsx'
import { blockPinchZoom } from './ui/noZoom.ts'
import { browserStore, loadGame, loadSettings } from './storage.ts'
import { readOptions, readOverrides } from './ui/options.ts'
import { browserAudio, createSound, playClick } from './ui/sound.ts'
import './ui/styles/fonts.css'
import './ui/styles/tokens.css'
import './ui/styles/app.css'
import './ui/styles/tile.css'
import './ui/styles/sheet.css'
import './ui/styles/controls.css'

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
createRoot(root).render(
  <StrictMode>
    <I18nextProvider i18n={createI18n(settings.language)}>
      <App
        options={options}
        settings={settings}
        sound={createSound(browserAudio, playClick)}
        now={Date.now}
        store={store}
        saved={overrides.game ? null : loadGame(store)}
        fromUrl={overrides.game}
      />
    </I18nextProvider>
  </StrictMode>,
)
