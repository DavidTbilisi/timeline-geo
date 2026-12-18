import { test, expect } from './fixtures'

// Period colours now come from the Figma tokens (--period-N →
// --tl-color-period-*). The old footer colour bar became the landing page's
// era navigation and the timeline's period strip.
test.describe('Period colours & navigation', () => {
  test('landing era navigation has 13 segments in token colours', async ({ page }) => {
    await page.goto('/')
    const segs = page.locator('.nav-seg')
    await expect(segs).toHaveCount(13)
    const expected = ['rgb(165, 91, 69)', 'rgb(172, 118, 86)', 'rgb(154, 119, 80)'] // #a55b45 #ac7656 #9a7750 (Figma)
    for (let i = 0; i < expected.length; i++) {
      expect(await segs.nth(i).evaluate(el => getComputedStyle(el).backgroundColor)).toBe(expected[i])
    }
  })

  test('clicking a segment navigates to the corresponding period', async ({ page }) => {
    await page.goto('/')
    await page.locator('.nav-seg').nth(2).click()
    await expect(page).toHaveURL(/\/period\/the-patriarchs/)
  })

  test('person lifespan bars use their period accent colour', async ({ page }) => {
    await page.goto('/period/first-generation')
    const accent = page.locator('.tl-event[data-kind="person"] .person-accent').first()
    await expect(accent).toBeAttached()
    expect(await accent.evaluate(el => getComputedStyle(el).backgroundColor)).toBe('rgb(165, 91, 69)')
  })

  test('period strip highlights the current period in its colour', async ({ page }) => {
    await page.goto('/period/egypt-to-canaan')
    await expect(page.locator('[data-testid="period-strip"] .pst-name.current')).toContainText('ეგვიპტედან')
    expect(await page.locator('[data-testid="period-strip"] .seg').evaluate(el => getComputedStyle(el).backgroundColor)).toBe('rgb(166, 124, 79)')
  })

  test('sidebar marks the active period after navigation', async ({ page }) => {
    await page.goto('/period/first-generation')
    await page.locator('[data-testid="period-sidebar"] .period-item').nth(1).click()
    await expect(page.locator('[data-testid="period-sidebar"] .period-item').nth(1)).toHaveAttribute('aria-current', 'true')
    await expect(page.locator('[data-testid="period-sidebar"] .period-item').first()).not.toHaveAttribute('aria-current', 'true')
  })
})
