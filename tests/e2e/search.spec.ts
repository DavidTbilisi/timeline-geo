import { test, expect } from './fixtures'

const INPUT = '[data-testid="app-header"] input'
const DROPDOWN = '.search-pop'

test.describe('Search — header dropdown', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/period/first-generation')
    await page.waitForSelector('.tl-event', { timeout: 10000 })
  })

  test('search input is visible in the header', async ({ page }) => {
    await expect(page.locator(INPUT)).toBeVisible()
    await expect(page.locator(INPUT)).toHaveAttribute('placeholder', /მოძებნეთ/)
  })

  test('typing shows matching results', async ({ page }) => {
    await page.locator(INPUT).fill('noah')
    await expect(page.locator(`${DROPDOWN} .pop-item`).first()).toBeVisible({ timeout: 3000 })
  })

  test('clicking a result selects the entry and opens the details panel', async ({ page }) => {
    await page.locator(INPUT).fill('adam')
    await page.locator(`${DROPDOWN} .pop-item`).first().click({ force: true })
    await expect(page).toHaveURL(/\/event\//)
    await expect(page.locator('[data-testid="details-panel"]')).toBeVisible({ timeout: 3000 })
  })

  test('clearing search hides the dropdown', async ({ page }) => {
    await page.locator(INPUT).fill('adam')
    await expect(page.locator(DROPDOWN)).toBeVisible({ timeout: 3000 })
    await page.locator(INPUT).fill('')
    await expect(page.locator(DROPDOWN)).toHaveCount(0)
  })

  test('shows no-results message for unknown query', async ({ page }) => {
    await page.locator(INPUT).fill('xyzxyzxyz_nonexistent')
    await expect(page.locator(`${DROPDOWN} .pop-count`)).toHaveText('შედეგი არ არის', { timeout: 3000 })
  })
})

// Figma 36:507 "Search and source details"
test.describe('Search — results view', () => {
  test('Enter opens the full results view with a source panel', async ({ page }) => {
    await page.goto('/period/egypt-to-canaan')
    await page.locator(INPUT).fill('moses')
    await page.locator(INPUT).press('Enter')
    await expect(page).toHaveURL(/\/search\?q=moses/)
    await expect(page.locator('[data-testid="search-view"] .sv-card').first()).toBeVisible()
    await expect(page.locator('[data-testid="source-panel"]')).toBeVisible()
  })

  test('type chips filter results and View opens the entry', async ({ page }) => {
    await page.goto('/search?q=moses')
    const cards = page.locator('[data-testid="search-view"] .sv-card')
    await expect(cards.first()).toBeVisible()
    await page.locator('.sv-types button', { hasText: 'პირები' }).click()
    await expect(cards).toHaveCount(1)
    await cards.first().locator('.sv-view').click()
    await expect(page).toHaveURL(/\/event\/moses/)
  })
})
