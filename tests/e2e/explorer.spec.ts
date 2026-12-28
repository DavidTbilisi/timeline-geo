import { test, expect } from './fixtures'

/**
 * The Explorer view (Figma "Timeline Explorer / Desktop"), mounted by the
 * app at /explore/:slug. Assertions use slugs and test ids, not copy, so
 * they hold in either locale.
 */
test.describe('Explorer view', () => {
  test.use({ viewport: { width: 1440, height: 1024 } })

  test.beforeEach(async ({ page }) => {
    await page.goto('/explore/egypt-to-canaan')
    await page.waitForSelector('.tlx-person')
  })

  test('shows the period with its people, events and a selected entry', async ({ page }) => {
    await expect(page.locator('.tlx-nav-item.router-link-exact-active')).toHaveCount(1)
    await expect(page.locator('.tlx-person[data-slug="moses"]')).toHaveCount(1)
    await expect(page.locator('.tlx-point[data-slug="exodus-and-the-red-sea-crossing"]')).toHaveCount(1)
    // Something is always selected, and the details panel shows it.
    const selected = page.locator('.tlx-point.is-selected, .tlx-person.is-selected')
    await expect(selected).toHaveCount(1)
    await expect(page.locator('[data-testid="explorer-details"] h2')).not.toBeEmpty()
    await expect(page.locator('[data-testid="explorer-range"]')).not.toBeEmpty()
  })

  test('clicking a person selects it and fills the details panel', async ({ page }) => {
    const moses = page.locator('.tlx-person[data-slug="moses"]')
    await moses.scrollIntoViewIfNeeded()
    await moses.click()
    await expect(moses).toHaveClass(/is-selected/)
    await expect(page.locator('.tlx-point.is-selected')).toHaveCount(0)
    await expect(page.locator('[data-testid="explorer-details"] h2')).toHaveText(/Moses|მოსე/)
  })

  test('an event that lasts for years is an event, not a person', async ({ page }) => {
    await page.goto('/explore/life-of-christ')
    await expect(page.locator('.tlx-point[data-slug="prophecies-of-the-end-of-time"]')).toHaveCount(1)
    await expect(page.locator('.tlx-person[data-slug="prophecies-of-the-end-of-time"]')).toHaveCount(0)
    await expect(page.locator('.tlx-person[data-slug="jesus"]')).toHaveCount(1)
  })

  test('an empty stretch offers an arrow that jumps to the nearest entry', async ({ page }) => {
    // With people hidden, the end of this period has no events: they all sit before 35 AD.
    await page.goto('/explore/life-of-christ')
    await page.click('[data-testid="explorer-filter-events"]')
    await page.locator('.tlx-scroll').evaluate((el) => el.scrollTo({ left: el.scrollWidth }))
    const arrows = page.locator('.tlx-jump')
    await expect(arrows).toHaveCount(1)
    await expect(arrows).toHaveClass(/tlx-jump--left/)
    await arrows.click()
    await expect(arrows).toHaveCount(0)
    await expect(page.locator('.tlx-point[data-slug="stoning-of-stephen"]')).toBeInViewport()
  })

  test('both side panels fold away, stay folded after a reload, and give the canvas their width', async ({ page }) => {
    const canvas = page.locator('.tlx-canvas')
    const before = (await canvas.boundingBox())!.width
    await page.click('[data-testid="explorer-fold-sidebar"]')
    await page.click('[data-testid="explorer-fold-details"]')
    await expect(page.locator('.tlx-sidebar')).toBeHidden()
    await expect(page.locator('[data-testid="explorer-details"]')).toBeHidden()
    expect((await canvas.boundingBox())!.width).toBeCloseTo(before + 252 + 342, 0)
    await page.reload()
    await expect(page.locator('.tlx-point').first()).toBeVisible()
    await expect(page.locator('.tlx-sidebar')).toBeHidden()
    await expect(page.locator('[data-testid="explorer-details"]')).toBeHidden()
    await page.click('[data-testid="explorer-fold-sidebar"]')
    await page.click('[data-testid="explorer-fold-details"]')
    await expect(page.locator('.tlx-sidebar')).toBeVisible()
    expect((await canvas.boundingBox())!.width).toBeCloseTo(before, 0)
  })

  test('the filter chips hide one band at a time', async ({ page }) => {
    await page.click('[data-testid="explorer-filter-people"]')
    await expect(page.locator('.tlx-point')).toHaveCount(0)
    await expect(page.locator('.tlx-person').first()).toBeVisible()
    await page.click('[data-testid="explorer-filter-events"]')
    await expect(page.locator('.tlx-person')).toHaveCount(0)
    await page.click('[data-testid="explorer-filter-all"]')
    await expect(page.locator('.tlx-person').first()).toBeVisible()
    await expect(page.locator('.tlx-point').first()).toBeVisible()
  })

  test('zooming rescales the canvas', async ({ page }) => {
    const moses = page.locator('.tlx-person[data-slug="moses"]')
    const before = (await moses.boundingBox())!.width
    await page.locator('.tlx-zoom button').last().click()
    await expect(page.locator('[data-testid="explorer-zoom"]')).toHaveText('125%')
    expect((await moses.boundingBox())!.width).toBeCloseTo(before * 1.25, 0)
  })

  test('the sidebar navigates between periods and stays in the Explorer', async ({ page }) => {
    await page.click('.tlx-nav-item[href$="/explore/the-judges"]')
    await expect(page).toHaveURL(/\/explore\/the-judges$/)
    await expect(page.locator('.tlx-nav-item.router-link-exact-active')).toHaveAttribute('href', /the-judges$/)
    await expect(page.locator('.tlx-person[data-slug="moses"]')).toHaveCount(0)
  })

  test('search selects an entry from another period', async ({ page }) => {
    await page.fill('[data-testid="explorer-search"]', 'Noah')
    await page.locator('.tlx-search .tlx-menu button').first().click()
    await expect(page).not.toHaveURL(/egypt-to-canaan/)
    await expect(page.locator('.tlx-point.is-selected, .tlx-person.is-selected')).toHaveCount(1)
  })

  test('the detail overlay opens and closes without leaving the Explorer', async ({ page }) => {
    await page.click('.tlx-details-open')
    await expect(page.locator('.detail-overlay')).toBeVisible()
    await page.locator('.detail-overlay button').first().click()
    await expect(page.locator('.detail-overlay')).toHaveCount(0)
    await expect(page).toHaveURL(/\/explore\/egypt-to-canaan$/)
  })

  test('saving an entry lists it under the saved menu', async ({ page }) => {
    const save = page.locator('.tlx-details-top button')
    await save.click()
    await expect(save).toHaveAttribute('aria-pressed', 'true')
    await page.click('.tlx-saved > button')
    await expect(page.locator('.tlx-saved .tlx-menu button')).toHaveCount(1)
  })
})
