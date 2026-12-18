import { test, expect } from './fixtures'

/**
 * Issue #60 (carried into the redesign): display headings use Playfair
 * Display, which has no Georgian glyphs, so the stack must fall back to a
 * Georgian serif rather than the system sans-serif.
 */
test.describe('Display heading font (issue #60)', () => {
  test('hero heading stack is Playfair with a Georgian serif fallback', async ({ page }) => {
    await page.goto('/')
    const heading = page.locator('.hero-title')
    await expect(heading).toBeVisible()
    const fontFamily = await heading.evaluate(el => getComputedStyle(el).fontFamily)
    expect(fontFamily).toMatch(/^['"]?Playfair Display['"]?\s*,/i)
    expect(fontFamily).toMatch(/Noto Serif Georgian/i)
  })
})
