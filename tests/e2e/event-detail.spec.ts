import { test, expect, openArticle } from './fixtures'

// Selection → details panel (Figma 62:770) → "Explore details" → article overlay.
test.describe('Event selection and details panel', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/period/first-generation')
    await page.waitForSelector('.tl-event', { timeout: 10000 })
  })

  test('clicking an entry opens the details panel and updates the URL', async ({ page }) => {
    await page.locator('.tl-event').first().click()
    await expect(page.locator('[data-testid="details-panel"]')).toBeVisible()
    await expect(page).toHaveURL(/\/event\//)
  })

  test('selected entry is marked on the canvas', async ({ page }) => {
    const first = page.locator('.tl-event').first()
    await first.click()
    await expect(first).toHaveAttribute('aria-pressed', 'true')
  })

  test('panel close button clears the selection and returns to /period/', async ({ page }) => {
    await page.locator('.tl-event').first().click()
    await page.locator('[data-testid="details-panel"] [aria-label="დეტალების დახურვა"]').click()
    await expect(page.locator('[data-testid="details-panel"]')).toHaveCount(0)
    await expect(page).toHaveURL(/\/period\//)
  })

  test('Escape closes the panel', async ({ page }) => {
    await page.locator('.tl-event').first().click()
    await expect(page.locator('[data-testid="details-panel"]')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('[data-testid="details-panel"]')).toHaveCount(0)
  })

  test('save button toggles state and stores the favorite', async ({ page }) => {
    await page.goto('/event/flood')
    const save = page.locator('[data-testid="details-save"]')
    await expect(save).toHaveAttribute('aria-pressed', 'false')
    await save.click()
    await expect(save).toHaveAttribute('aria-pressed', 'true')
    await page.waitForFunction(() => (JSON.parse(localStorage.getItem('tl-geo-favorites') ?? '[]') as string[]).includes('flood'))
  })
})

test.describe('Event article overlay', () => {
  test('navigating directly to /event/:slug selects the entry', async ({ page }) => {
    await page.goto('/event/adam')
    await expect(page.locator('[data-testid="details-panel"]')).toBeVisible({ timeout: 5000 })
    await expect(page.locator('[data-slug="adam"]')).toHaveAttribute('aria-pressed', 'true')
  })

  test('"Explore details" opens the overlay with the title', async ({ page }) => {
    await openArticle(page, 'adam')
    await expect(page.locator('.detail-overlay h1')).not.toBeEmpty()
  })

  test('overlay has at least four tabs (article, scriptures, related, images)', async ({ page }) => {
    await openArticle(page, 'adam')
    for (const tab of ['article', 'scriptures', 'related', 'images']) {
      await expect(page.locator(`[data-testid="tab-${tab}"]`)).toBeVisible()
    }
  })

  test('switching tabs works', async ({ page }) => {
    await openArticle(page, 'adam')
    await page.locator('[data-testid="tab-scriptures"]').click()
    const content = page.locator('.detail-overlay .flex-1.overflow-y-auto')
    await expect(content).toBeVisible()
    await page.locator('[data-testid="tab-related"]').click()
    await expect(content).toBeVisible()
  })

  test('back button closes the overlay but keeps the selection', async ({ page }) => {
    await openArticle(page, 'adam')
    await page.locator('.detail-overlay button').first().click()
    await expect(page.locator('.detail-overlay')).toHaveCount(0)
    await expect(page).toHaveURL(/\/event\/adam/)
    await expect(page.locator('[data-testid="details-panel"]')).toBeVisible()
  })

  test('overlay is a fixed full-screen layer', async ({ page }) => {
    await openArticle(page, 'adam')
    expect(await page.locator('.detail-overlay').evaluate(el => getComputedStyle(el).position)).toBe('fixed')
  })

  // Regression for #37 — HTML entities in dates/description must be decoded.
  test('overlay dates and description decode HTML entities (issue #37)', async ({ page }) => {
    await openArticle(page, 'adam')
    const overlay = page.locator('.detail-overlay')
    const dates = await overlay.locator('h1 + p').textContent()
    expect(dates ?? '').not.toMatch(/&#?\w+;/)
    expect(dates ?? '').not.toContain('<span>')
    expect(dates ?? '').toContain('–')
    await page.locator('[data-testid="tab-article"]').click()
    const desc = await overlay.locator('.flex-1.overflow-y-auto p.font-semibold').first().textContent()
    expect(desc ?? '').not.toMatch(/&#?\w+;/)
    expect(desc ?? '').toContain('"red"')
  })

  test('overlay favorite button toggles state', async ({ page }) => {
    await openArticle(page, 'adam')
    const fav = page.locator('[data-testid="favorite-button"]')
    const before = await fav.getAttribute('aria-pressed')
    await fav.click()
    await expect(fav).toHaveAttribute('aria-pressed', before === 'true' ? 'false' : 'true')
  })
})
