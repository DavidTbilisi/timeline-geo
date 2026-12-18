import { test, expect } from './fixtures'

test.describe('Timeline parallax layers', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/period/first-generation')
    await page.waitForSelector('.tl-stage', { timeout: 10000 })
  })

  test('.tl-paper layer exists and is transparent (parchment comes from the canvas)', async ({ page }) => {
    const paper = page.locator('.tl-paper')
    await expect(paper).toBeAttached()
    expect(await paper.evaluate(el => getComputedStyle(el).backgroundImage)).toBe('none')
  })

  test('.tl-grid layer exists and moves at a slower rate than the stage', async ({ page }) => {
    const grid = page.locator('.tl-grid')
    await expect(grid).toBeAttached()
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(400)
    const tx = (sel: string) => page.locator(sel).evaluate(el => {
      const m = el.style.transform.match(/translate3d\((-?[\d.]+)px/)
      return m ? parseFloat(m[1]) : 0
    })
    expect(Math.abs(await tx('.tl-grid'))).toBeLessThan(Math.abs(await tx('.tl-stage')))
  })

  test('legacy .tl-period-bg layer is no longer rendered', async ({ page }) => {
    await expect(page.locator('.tl-period-bg')).toHaveCount(0)
  })
})
