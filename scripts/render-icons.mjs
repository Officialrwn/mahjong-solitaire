// Renders public/icon.svg to the PNG icons with the Playwright Chromium already installed.
// Run after changing the SVG: node scripts/render-icons.mjs
import { readFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const svg = await readFile(new URL('../public/icon.svg', import.meta.url), 'utf8')
const FELT = '#1f5a45'

/** `scale` < 1 shrinks the art onto the felt, keeping it inside a maskable icon's safe circle. */
const ICONS = [
  { file: 'apple-touch-icon.png', size: 180, scale: 1 },
  { file: 'icon-192.png', size: 192, scale: 1 },
  { file: 'icon-512.png', size: 512, scale: 1 },
  { file: 'icon-maskable-512.png', size: 512, scale: 0.8 },
]

const browser = await chromium.launch()
try {
  for (const { file, size, scale } of ICONS) {
    const page = await browser.newPage({ viewport: { width: size, height: size } })
    const art = Math.round(size * scale)
    await page.setContent(
      `<body style="margin:0;background:${FELT};display:grid;place-items:center;width:${size}px;height:${size}px">` +
        `<div style="width:${art}px;height:${art}px">${svg.replace('<svg ', '<svg style="width:100%;height:100%;display:block" ')}</div></body>`,
    )
    await page.screenshot({ path: new URL(`../public/${file}`, import.meta.url).pathname, omitBackground: false })
    await page.close()
    console.log(`public/${file} ${size}×${size}`)
  }
} finally {
  await browser.close()
}
