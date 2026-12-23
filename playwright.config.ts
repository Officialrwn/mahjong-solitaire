import { defineConfig, devices } from '@playwright/test'

const iphone = devices['iPhone 15']
const iphoneSideways = devices['iPhone 15 landscape']

// The iphone-* projects (WebKit) are the target. This machine cannot run WebKit
// (missing system libraries), so `npm run e2e` runs the temporary chromium-* projects,
// which use the same iPhone viewports. `npm run e2e:webkit` runs the WebKit ones.
const chromiumAs = (device: typeof iphone) => ({
  ...devices['Desktop Chrome'],
  viewport: device.viewport,
  deviceScaleFactor: device.deviceScaleFactor,
  isMobile: true,
  hasTouch: true,
  userAgent: device.userAgent,
})

export default defineConfig({
  testDir: 'e2e',
  // Builds the last release without the new-version notice once (dist-old/), for the update tests.
  globalSetup: './e2e/oldRelease.mjs',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'retain-on-failure' },
  projects: [
    { name: 'iphone-upright', use: { ...iphone } },
    { name: 'iphone-sideways', use: { ...iphoneSideways } },
    { name: 'chromium-iphone-upright', use: chromiumAs(iphone) },
    { name: 'chromium-iphone-sideways', use: chromiumAs(iphoneSideways) },
  ],
  webServer: [
    // The default build: the family feature is off, every match brings a tile card.
    { command: 'npm run build && npm run preview', url: 'http://127.0.0.1:4173', reuseExistingServer: false, timeout: 180_000 },
    // A family-on build (FAMILY_PATH set) for the family specs (FAMILY_URL). The test family
    // (e2e/fixtures/family: drawn portraits, one photo missing) is never in a build: those specs serve it
    // at the game's family/ folder from disk.
    {
      command: 'FAMILY_PATH=family/ vite build --outDir dist-family --emptyOutDir && vite preview --outDir dist-family --port 4174 --bypass-lock',
      url: 'http://127.0.0.1:4174',
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
})
