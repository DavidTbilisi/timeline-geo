import { test, expect } from './fixtures'

// The redesign keeps one date bar, pinned to the bottom of the framed canvas,
// with the teal year pill on the center line (Figma 5:34 / 1:2).
test.describe('Date bar & center line', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/period/first-generation')
    await page.waitForSelector('.tl-datebar-bottom', { timeout: 10000 })
  })

  test('bottom date bar is rendered at 66px', async ({ page }) => {
    const bar = page.locator('.tl-datebar-bottom')
    await expect(bar).toBeVisible()
    expect(await bar.evaluate(el => el.getBoundingClientRect().height)).toBeCloseTo(66, 0)
  })

  test('date bar contains tick marks', async ({ page }) => {
    expect(await page.locator('.tl-datebar-bottom .absolute.w-px').count()).toBeGreaterThan(10)
  })

  test('date bar labels contain Georgian BC text', async ({ page }) => {
    expect(await page.locator('.tl-datebar-bottom span').first().textContent()).toMatch(/ძვ\.წ\./)
  })

  test('center line and year pill sit at the canvas center', async ({ page }) => {
    const canvas = await page.locator('[data-testid="tl-canvas"]').boundingBox()
    const line = await page.locator('.tl-center-line').boundingBox()
    const pill = await page.locator('[data-testid="year-bubble"]').boundingBox()
    if (!canvas || !line || !pill) throw new Error('missing boxes')
    const center = canvas.x + canvas.width / 2
    expect(Math.abs(line.x - center)).toBeLessThan(2)
    expect(Math.abs(pill.x + pill.width / 2 - center)).toBeLessThan(10)
  })

  test('date bar translates when the timeline scrolls', async ({ page }) => {
    const bar = page.locator('.tl-datebar-bottom')
    const before = await bar.evaluate(el => el.style.transform)
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(400)
    expect(await bar.evaluate(el => el.style.transform)).not.toEqual(before)
  })

  test('date bar labels switch to AD for post-BC periods', async ({ page }) => {
    await page.goto('/period/life-of-christ')
    await page.waitForSelector('.tl-datebar-bottom span')
    const labels = await page.locator('.tl-datebar-bottom span').allTextContents()
    expect(labels.some(l => l.includes('ახ.წ.'))).toBe(true)
  })
})
