import { defineConfig } from 'vitest/config'
import { loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const FELT = '#1f5a45'
const BAR = '#173f31'

export default defineConfig(({ mode }) => ({
  // Served at the root of its domain; BASE_PATH=/repo-name/ builds it for a GitHub Pages project path.
  base: loadEnv(mode, '.', '').BASE_PATH || '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // The icons are already in globPatterns; listing them again would duplicate precache entries.
      includeManifestIcons: false,
      manifest: {
        name: 'Mahjong Solitaire',
        short_name: 'Mahjong',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        theme_color: BAR,
        background_color: FELT,
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg}'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  test: { include: ['src/**/*.test.ts'] },
}))
