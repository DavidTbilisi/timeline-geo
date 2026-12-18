import { test, expect } from './fixtures'

// Figma 62:772 "Timeline canvas": parchment frame, no legacy paper image or
// period painting layer, dark period sidebar.
test.describe('Timeline visuals', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/period/first-generation')
    await page.waitForSelector('.tl-stage', { timeout: 10000 })
  })

  test('canvas has the parchment gradient background', async ({ page }) => {
    const bg = await page.locator('[data-testid="tl-canvas"]').evaluate(el => getComputedStyle(el).backgroundImage)
    expect(bg).toContain('linear-gradient')
  })

  test('no legacy period painting layer', async ({ page }) => {
    await expect(page.locator('.tl-period-bg')).toHaveCount(0)
    await expect(page.locator('.tl-period-bg-slice')).toHaveCount(0)
  })

  test('dark period sidebar lists 13 periods with the active one marked', async ({ page }) => {
    const items = page.locator('[data-testid="period-sidebar"] .period-item')
    await expect(items).toHaveCount(13)
    await expect(items.first()).toHaveAttribute('aria-current', 'true')
    expect(await page.locator('[data-testid="period-sidebar"]').evaluate(el => getComputedStyle(el).backgroundColor)).toBe('rgb(56, 43, 39)')
  })
})
