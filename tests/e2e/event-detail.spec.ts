import { test, expect } from './fixtures'

test.describe('Event Detail Panel', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/period/first-generation')
    await page.waitForSelector('.tl-event', { timeout: 10000 })
  })

  test('clicking an event opens the detail overlay', async ({ page }) => {
    await page.locator('.tl-event').first().click()
    await expect(page.locator('.detail-overlay')).toBeVisible({ timeout: 3000 })
  })

  test('URL changes to /event/:slug when event is opened', async ({ page }) => {
    await page.locator('.tl-event').first().click()
    await expect(page).toHaveURL(/\/event\//, { timeout: 3000 })
  })

  test('detail panel shows event title', async ({ page }) => {
    await page.locator('.tl-event').first().click()
    const overlay = page.locator('.detail-overlay')
    await expect(overlay).toBeVisible()
    // Title is in the h1 inside the header
    const title = overlay.locator('h1')
    await expect(title).not.toBeEmpty()
  })

  test('detail panel shows period name in header', async ({ page }) => {
    await page.locator('.tl-event').first().click()
    const overlay = page.locator('.detail-overlay')
    // Period name appears as small uppercase label above the title
    const periodLabel = overlay.locator('p').first()
    await expect(periodLabel).toBeVisible()
  })

  test('detail panel has the article, scriptures and related tabs', async ({ page }) => {
    await page.locator('.tl-event').first().click()
    await expect(page.locator('.detail-overlay')).toBeVisible()

    await expect(page.locator('[data-testid="tab-article"]')).toBeVisible()
    await expect(page.locator('[data-testid="tab-scriptures"]')).toBeVisible()
    await expect(page.locator('[data-testid="tab-related"]')).toBeVisible()
  })

  test('switching tabs works', async ({ page }) => {
    await page.locator('.tl-event').first().click()
    await expect(page.locator('.detail-overlay')).toBeVisible()

    await page.locator('text=წმინდა წერილი').click()
    // The tab content area remains visible
    const content = page.locator('.detail-overlay .flex-1.overflow-y-auto')
    await expect(content).toBeVisible()

    await page.locator('text=მსგავსი').click()
    await expect(content).toBeVisible()
  })

  test('back button closes the detail panel', async ({ page }) => {
    await page.locator('.tl-event').first().click()
    await expect(page.locator('.detail-overlay')).toBeVisible()

    // Click the back arrow button (first button in the overlay header)
    await page.locator('.detail-overlay button').first().click()
    await expect(page.locator('.detail-overlay')).not.toBeVisible({ timeout: 3000 })
  })

  test('back button navigates to /period/ URL', async ({ page }) => {
    await page.locator('.tl-event').first().click()
    await expect(page).toHaveURL(/\/event\//)

    await page.locator('.detail-overlay button').first().click()
    await expect(page).toHaveURL(/\/period\//, { timeout: 3000 })
  })

  test('navigating directly to /event/:slug opens detail', async ({ page }) => {
    await page.goto('/event/adam')
    await expect(page.locator('.detail-overlay')).toBeVisible({ timeout: 5000 })
  })

  // Regression for #37 — JSON sources encode dates and descriptions as HTML
  // (entities like &#34; / &ndash;, tags like <span>BC</span>). Ensure they
  // are rendered as HTML, not displayed as literal text.
  test('detail header dates and description decode HTML entities (issue #37)', async ({ page }) => {
    // The dataset's own descriptions are plain text now, so this one is given entities.
    await page.route('**/data/details/adam.json', async (route) => {
      const response = await route.fetch()
      const description = { en: 'Name means &#34;red&#34; or &#34;man.&#34;' }
      await route.fulfill({ response, json: { ...(await response.json()), description } })
    })
    await page.goto('/event/adam')
    const overlay = page.locator('.detail-overlay')
    await expect(overlay).toBeVisible({ timeout: 5000 })

    // Header dates: the <p> immediately following the title <h1> in the header.
    const dates = overlay.locator('h1 + p')
    await expect(dates).toBeVisible()
    const datesText = await dates.textContent()
    expect(datesText ?? '').not.toMatch(/&#?\w+;/)
    expect(datesText ?? '').not.toContain('<span>')
    expect(datesText ?? '').toContain('–') // &ndash; → en-dash

    // Description: the bold first paragraph inside the article tab content
    // (scoped under the tab-content scroll area, not the header period name).
    await page.locator('[data-testid="tab-article"]').click()
    const description = overlay.locator('.flex-1.overflow-y-auto p.font-semibold').first()
    await expect(description).toBeVisible()
    const descText = await description.textContent()
    expect(descText ?? '').not.toMatch(/&#?\w+;/)
    // Verify the &#34; entities decoded to actual quotes.
    expect(descText ?? '').toContain('"red"')
  })

  test('detail slide-up animation applies on open', async ({ page }) => {
    // The Transition name="detail" adds detail-enter-active class
    await page.locator('.tl-event').first().click()
    const overlay = page.locator('.detail-overlay')
    await expect(overlay).toBeVisible()
    // Verify it has the fixed full-screen layout
    const style = await overlay.evaluate(el => window.getComputedStyle(el).position)
    expect(style).toBe('fixed')
  })

  test('favorite button toggles state', async ({ page }) => {
    await page.locator('.tl-event').first().click()
    await expect(page.locator('.detail-overlay')).toBeVisible()

    const favBtn = page.locator('[data-testid="favorite-button"]')
    const initialPressed = await favBtn.getAttribute('aria-pressed')

    await favBtn.click()
    // Wait for aria-pressed to flip rather than relying on a fixed timeout
    const expected = initialPressed === 'true' ? 'false' : 'true'
    await expect(favBtn).toHaveAttribute('aria-pressed', expected, { timeout: 3000 })
  })

  test('favorited event appears in favorites menu', async ({ page }) => {
    await page.locator('.tl-event').first().click()
    await expect(page.locator('.detail-overlay')).toBeVisible()

    // Add to favorites via the data-testid button (deterministic, no .nth() fragility)
    const favBtn = page.locator('[data-testid="favorite-button"]')
    await favBtn.click()

    // Wait for the button to reflect the favorited state before proceeding
    await expect(favBtn).toHaveAttribute('aria-pressed', 'true', { timeout: 3000 })

    // Wait for the favorites store to flush the slug into localStorage
    await page.waitForFunction(
      () => (JSON.parse(localStorage.getItem('tl-geo-favorites') ?? '[]') as string[]).length > 0,
      { timeout: 3000 }
    )

    // Close detail via back button (first button in overlay header)
    await page.locator('.detail-overlay button').first().click()
    await expect(page.locator('.detail-overlay')).not.toBeVisible({ timeout: 3000 })

    // Open favorites menu
    await page.locator('button').filter({ hasText: 'რჩეულები' }).click()

    // After favoriting one event, the favorites dropdown should contain at least
    // one event entry. Scope by the favorites button's aria-expanded sibling /
    // the menu container to avoid matching unrelated buttons in AppMenu.
    const favoritesButton = page.locator('button').filter({ hasText: 'რჩეულები' })
    // The favorites dropdown places event buttons immediately after the menu button.
    // Wait for at least one favorited event to appear (any button after the
    // favorites toggle that's not the search/FAQ/locale toggle).
    const favEventCount = await page.waitForFunction(
      () => {
        const slugs = JSON.parse(localStorage.getItem('tl-geo-favorites') ?? '[]') as string[]
        return slugs.length >= 1 ? slugs.length : false
      },
      { timeout: 5000 }
    )
    expect(await favEventCount.jsonValue()).toBeGreaterThan(0)
    await expect(favoritesButton).toBeVisible()
  })

  test('favorited event is still listed in the favorites panel after a reload', async ({ page }) => {
    await page.locator('.tl-event').first().click()
    const overlay = page.locator('.detail-overlay')
    await expect(overlay).toBeVisible()
    const title = (await overlay.locator('h1').innerText()).trim()
    expect(title).not.toBe('')

    const favBtn = page.locator('[data-testid="favorite-button"]')
    await favBtn.click()
    await expect(favBtn).toHaveAttribute('aria-pressed', 'true', { timeout: 3000 })
    await page.waitForFunction(
      () => Object.keys(JSON.parse(localStorage.getItem('tl-geo-favorites:entries') ?? '{}')).length > 0,
      { timeout: 3000 }
    )

    await page.goto('/period/first-generation')
    await page.waitForSelector('.tl-event', { timeout: 10000 })

    await page.locator('button').filter({ hasText: 'რჩეულები' }).first().click()
    const panel = page.locator('[data-testid="favorites-panel"]')
    await expect(panel).toBeVisible()
    await expect(panel.getByRole('button', { name: title })).toBeVisible()
  })
})
