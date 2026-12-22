import { expect, test } from '@playwright/test'

// Like iOS: resume only works inside a pointerup or click, never a touch pointerdown.
// Plain JS (the e2e files compile without DOM types). It counts oscillators in window.oscillators.
const FAKE_AUDIO = `
window.oscillators = 0
const node = { connect: (n) => n, start() {}, stop() {} }
const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} })
class FakeAudioContext {
  state = 'suspended'
  currentTime = 0
  destination = {}
  async resume() {
    if (['pointerup', 'click'].includes(window.event?.type)) this.state = 'running'
  }
  createOscillator() {
    window.oscillators++
    return { ...node, type: 'sine', frequency: param() }
  }
  createGain() {
    return { ...node, gain: param() }
  }
}
window.AudioContext = FakeAudioContext
`

test.beforeEach(async ({ page }) => {
  await page.addInitScript({ content: FAKE_AUDIO })
  await page.goto('/?layout=easy2&seed=7')
})

test('the first match plays the click when audio unlocks only on pointerup or click', async ({ page }) => {
  await page.getByRole('button', { name: 'Hint', exact: true }).tap()
  const ringed = page.locator('.tile.hint')
  await expect(ringed).toHaveCount(2)
  const ids = await ringed.evaluateAll((els) => els.map((el) => el.getAttribute('data-id')))
  for (const id of ids) await page.locator(`.tile[data-id="${id}"]`).tap()
  await expect(page.getByTestId('status')).toContainText('34 tiles left')
  expect(await page.evaluate('window.oscillators')).toBe(2)
})
