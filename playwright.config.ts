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
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'retain-on-failure' },
  projects: [
    { name: 'iphone-upright', use: { ...iphone } },
    { name: 'iphone-sideways', use: { ...iphoneSideways } },
    { name: 'chromium-iphone-upright', use: chromiumAs(iphone) },
    { name: 'chromium-iphone-sideways', use: chromiumAs(iphoneSideways) },
  ],
  webServer: {
    // The test family folder (drawn portraits, one photo missing) sits next to the built game at
    // e2e-family/; only the family specs route the game's family/ to it, so the others play without cards.
    command: 'npm run build && cp -r e2e/fixtures/family dist/e2e-family && npm run preview',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
  },
})
