import { test, expect } from './fixtures'

// Figma "Timeline Explorer / Desktop": header · period sidebar · heading +
// toolbar · framed canvas (People / Events lanes) · period strip.
test.describe('Timeline View', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/period/first-generation')
    await page.waitForSelector('.tl-event', { timeout: 10000 })
  })

  test('renders the stage inside the framed canvas', async ({ page }) => {
    await expect(page.locator('[data-testid="tl-canvas"]')).toBeVisible()
    await expect(page.locator('[data-testid="tl-canvas"] .tl-stage')).toBeAttached()
  })

  test('shows the bottom date bar with year labels', async ({ page }) => {
    await expect(page.locator('.tl-datebar-bottom')).toBeAttached()
    await expect(page.locator('.tl-datebar-bottom span').first()).toBeVisible()
  })

  test('year bubble shows current year in Georgian', async ({ page }) => {
    const bubble = page.locator('[data-testid="year-bubble"]')
    await expect(bubble).toBeVisible()
    expect(await bubble.textContent()).toMatch(/ძვ\.წ\./)
  })

  test('shows a center line indicator', async ({ page }) => {
    await expect(page.locator('.tl-center-line')).toBeAttached()
  })

  test('heading and sidebar show the active period', async ({ page }) => {
    await expect(page.locator('[data-testid="period-title"]')).toContainText('პირველი თაობა')
    await expect(page.locator('[data-testid="period-sidebar"] [aria-current="true"]')).toContainText('პირველი თაობა')
  })

  test('canvas header shows the visible year range', async ({ page }) => {
    await expect(page.locator('[data-testid="visible-range"]')).toHaveText(/\d+–\d+/)
  })

  test('renders people lifespans and events in separate lanes', async ({ page }) => {
    await expect(page.locator('.tl-event[data-kind="person"]').first()).toBeVisible()
    expect(await page.locator('.tl-event').count()).toBeGreaterThan(0)
    await expect(page.locator('.lane-label').first()).toBeVisible()
  })

  test('paper layer exists for the transform pipeline', async ({ page }) => {
    await expect(page.locator('.tl-paper')).toBeAttached()
  })

  test('keyboard arrow keys scroll the timeline', async ({ page }) => {
    const stage = page.locator('.tl-stage')
    const before = await stage.evaluate(el => el.style.transform)
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(400)
    expect(await stage.evaluate(el => el.style.transform)).not.toEqual(before)
  })

  test('sidebar lists all 13 periods', async ({ page }) => {
    await expect(page.locator('[data-testid="period-sidebar"] .period-item')).toHaveCount(13)
  })

  test('clicking a sidebar period changes the active period', async ({ page }) => {
    await page.locator('[data-testid="period-sidebar"] .period-item').nth(1).click()
    await expect(page).toHaveURL(/\/period\/noah-and-the-flood/)
    await expect(page.locator('[data-testid="period-title"]')).toContainText('ნოე')
  })

  test('period strip links to the next period', async ({ page }) => {
    await expect(page.locator('[data-testid="period-strip"]')).toBeVisible()
    await page.locator('[data-testid="period-strip"] button').last().click()
    await expect(page.locator('[data-testid="period-title"]')).toContainText('ნოე')
  })

  test('navigating via URL slug loads correct period', async ({ page }) => {
    await page.goto('/period/united-kingdom')
    await expect(page.locator('[data-testid="period-title"]')).toContainText('გაერთიანებული სამეფო')
  })

  test('zoom control changes the zoom level', async ({ page }) => {
    const out = page.locator('.tb-zoom output')
    await expect(out).toHaveText('100%')
    await page.locator('.tb-zoom button').last().click()
    await expect(out).toHaveText('125%')
  })

  test('zooming out to 25% shows the period overview', async ({ page }) => {
    for (let i = 0; i < 3; i++) await page.locator('.tb-zoom button').first().click()
    await expect(page.locator('[data-testid="scale-view"]')).toBeVisible()
    await expect(page.locator('[data-testid="scale-panel"]')).toBeVisible()
  })

  test('full-screen mode hides the sidebar and can be exited', async ({ page }) => {
    await page.locator('[data-testid="fullscreen-toggle"]').click()
    await expect(page.locator('[data-testid="period-sidebar"]')).toHaveCount(0)
    await page.locator('[data-testid="fullscreen-exit"]').click()
    await expect(page.locator('[data-testid="period-sidebar"]')).toBeVisible()
  })

  test('lane chips filter people / events', async ({ page }) => {
    await page.locator('.tb-chip[aria-label="მოვლენები"]').click()
    await expect(page.locator('.tl-event[data-kind="person"]')).toHaveCount(0)
    await page.locator('.tb-chip', { hasText: 'ყველა' }).click()
    await expect(page.locator('.tl-event[data-kind="person"]').first()).toBeAttached()
  })

  // Regression for #39 — card title attributes must be plain text.
  test('event card title attribute is plain text (issue #39)', async ({ page }) => {
    await page.goto('/period/divided-kingdom')
    await page.waitForSelector('.tl-event.minor', { timeout: 10000 })
    const titles = await page.locator('.tl-event').evaluateAll(els => els.map(el => el.getAttribute('title')))
    expect(titles.length).toBeGreaterThan(0)
    for (const t of titles) {
      expect(t ?? '').not.toMatch(/<[^>]+>/)
      expect(t ?? '').not.toMatch(/&#?\w+;/)
    }
  })
})
