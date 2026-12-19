import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './ui/App.tsx'
import { blockPinchZoom } from './ui/noZoom.ts'
import { readOptions } from './ui/options.ts'
import { DEFAULT_SETTINGS } from './ui/settings.ts'
import { browserAudio, createSound, playClick } from './ui/sound.ts'
import './ui/styles/fonts.css'
import './ui/styles/tokens.css'
import './ui/styles/app.css'
import './ui/styles/tile.css'

blockPinchZoom(document)
const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')
createRoot(root).render(
  <StrictMode>
    <App options={readOptions(location.search)} settings={DEFAULT_SETTINGS} sound={createSound(browserAudio, playClick)} />
  </StrictMode>,
)
