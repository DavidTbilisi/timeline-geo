import { test, expect } from './fixtures'

// Figma "Timeline / Period overview" (3:14).
test.describe('Landing Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('shows the app title in Georgian', async ({ page }) => {
    await expect(page).toHaveTitle(/ბიბლიური ქრონოლოგია/)
  })

  test('renders all 13 period cards', async ({ page }) => {
    await expect(page.locator('[data-testid^="period-card-"]')).toHaveCount(13)
  })

  test('period cards show Georgian names', async ({ page }) => {
    await expect(page.getByTestId('period-card-1').getByRole('heading', { name: 'პირველი თაობა' })).toBeVisible()
    await expect(page.getByTestId('period-card-2').getByRole('heading', { name: 'ნოე და წარღვნა' })).toBeVisible()
    await expect(page.getByTestId('period-card-3').getByRole('heading', { name: 'პატრიარქები' })).toBeVisible()
  })

  test('era labels are shown in Georgian', async ({ page }) => {
    await expect(page.locator('text=პატრიარქების ეპოქა')).toBeVisible()
    await expect(page.locator('text=ისრაელის ეპოქა')).toBeVisible()
    await expect(page.locator('text=ქრისტეს ეპოქა')).toBeVisible()
  })

  test('clicking a period card navigates to timeline', async ({ page }) => {
    await page.getByTestId('period-card-1').click()
    await expect(page).toHaveURL(/\/period\/first-generation/)
  })

  test('language toggle switches to English and back', async ({ page }) => {
    const toggle = page.locator('[data-testid="app-header"] button', { hasText: 'EN' })
    await toggle.click()
    await expect(page.getByTestId('period-card-1').getByRole('heading', { name: 'First Generation' })).toBeVisible()
    await toggle.click()
    await expect(page.getByTestId('period-card-1').getByRole('heading', { name: 'პირველი თაობა' })).toBeVisible()
  })
})
