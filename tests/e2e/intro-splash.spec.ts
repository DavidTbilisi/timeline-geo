import { test, expect } from './fixtures'

/**
 * The redesign (Figma 3:14) removed the original site's IntroSplash: the
 * landing page must be usable on the very first visit, with nothing
 * covering it.
 */
test.describe('No intro splash', () => {
  test('first visit shows the landing directly', async ({ page }) => {
    await page.addInitScript(() => sessionStorage.removeItem('tl-intro-seen'))
    await page.goto('/')
    await expect(page.locator('[data-testid="landing-view"]')).toBeVisible({ timeout: 5000 })
    await expect(page.locator('.fixed.inset-0.z-50')).not.toBeAttached()
    await page.getByTestId('period-card-1').click()
    await expect(page).toHaveURL(/\/period\/first-generation/)
  })
})
