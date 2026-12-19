import { expect, test } from '@playwright/test'

test('the page loads and shows the app root', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('app-root')).toBeVisible()
})
