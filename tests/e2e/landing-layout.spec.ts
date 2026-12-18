import { test, expect } from './fixtures'

// Layout checks for the redesigned landing (Figma 3:14): hero + quick facts,
// data overview metrics, period card row, era navigation.
test.describe('Landing layout — Figma period overview', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('hero shows the title and quick facts', async ({ page }) => {
    await expect(page.locator('.hero-title')).toBeVisible()
    const facts = page.locator('[data-testid="quick-facts"]')
    await expect(facts).toContainText('13')
    await expect(facts).toContainText('2')
  })

  test('data overview shows real people and event counts', async ({ page }) => {
    await expect(page.locator('[data-testid="metric-people"] .metric-value')).toHaveText(/^\d+$/)
    await expect(page.locator('[data-testid="metric-events"] .metric-value')).toHaveText(/^\d+$/)
    await expect(page.locator('[data-testid="metric-places"] .metric-value')).toHaveText('—')
  })

  test('era navigation has one segment per period and navigates', async ({ page }) => {
    await expect(page.locator('.nav-seg')).toHaveCount(13)
    await page.locator('.nav-seg').nth(3).click()
    await expect(page).toHaveURL(/\/period\/egypt-to-canaan/)
  })

  test('the dark header is visible above the hero', async ({ page }) => {
    const header = await page.locator('[data-testid="app-header"]').boundingBox()
    const hero = await page.locator('.lp-hero').boundingBox()
    expect(header && hero && header.y + header.height <= hero.y + 1).toBeTruthy()
  })
})
