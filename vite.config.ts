import { defineConfig } from 'vitest/config'
import { loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { familyFolder, urlUnder } from './src/core/familyPath.ts'
import { noFamilyInBuild } from './scripts/no-family-in-build.mjs'

const FELT = '#1f5a45'
const BAR = '#173f31'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  // Served at the root of its domain; BASE_PATH=/repo-name/ builds it for a GitHub Pages project path.
  const base = env.BASE_PATH || '/'
  // The family folder (family.json and photos) next to the game, never in the build: FAMILY_PATH, default family/.
  const family = familyFolder(env.FAMILY_PATH)
  const familyUrl = `${base.endsWith('/') ? base : `${base}/`}${family}`
  return {
    base,
    define: { __FAMILY_PATH__: JSON.stringify(family) },
    plugins: [
      react(),
      noFamilyInBuild(family),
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
          globIgnores: [`${family}**`],
          cleanupOutdatedCaches: true,
          // Not precached (not in the build): family.json network first, so a change shows on the next
          // launch; the photos from the cache, not downloaded again each launch (kept up to a week).
          runtimeCaching: [
            {
              urlPattern: urlUnder(familyUrl, 'family\\.json'),
              handler: 'NetworkFirst',
              options: { cacheName: 'family-data', networkTimeoutSeconds: 4, cacheableResponse: { statuses: [200] } },
            },
            {
              urlPattern: urlUnder(familyUrl, '[^/?]+\\.(jpe?g|png|webp|gif|avif)', 'i'),
              handler: 'CacheFirst',
              options: {
                cacheName: 'family-photos',
                cacheableResponse: { statuses: [200] },
                expiration: { maxEntries: 60, maxAgeSeconds: 7 * 24 * 3600 },
              },
            },
          ],
        },
      }),
    ],
    server: { host: '127.0.0.1', port: 5173, strictPort: true },
    preview: { host: '127.0.0.1', port: 4173, strictPort: true },
    test: { include: ['src/**/*.test.ts', 'scripts/**/*.test.mjs'] },
  }
})
