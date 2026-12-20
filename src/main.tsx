import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { I18nextProvider } from 'react-i18next'
import { createI18n } from './i18n/index.ts'
import { App } from './ui/App.tsx'
import { blockPinchZoom } from './ui/noZoom.ts'
import { readOptions } from './ui/options.ts'
import { DEFAULT_SETTINGS } from './ui/settings.ts'
import { browserAudio, createSound, playClick } from './ui/sound.ts'
import './ui/styles/fonts.css'
import './ui/styles/tokens.css'
import './ui/styles/app.css'
import './ui/styles/tile.css'
import './ui/styles/sheet.css'
import './ui/styles/controls.css'

blockPinchZoom(document)
const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')
const options = readOptions(location.search)
createRoot(root).render(
  <StrictMode>
    <I18nextProvider i18n={createI18n(options.language)}>
      <App
        options={options}
        settings={{ ...DEFAULT_SETTINGS, language: options.language }}
        sound={createSound(browserAudio, playClick)}
        now={Date.now}
      />
    </I18nextProvider>
  </StrictMode>,
)
