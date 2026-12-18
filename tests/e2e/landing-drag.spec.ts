/**
 * Drag scrolling on the landing period-card row (Figma 3:14). The row is a
 * native horizontal scroller; mouse drag moves `scrollLeft`, and a drag of
 * more than 5 px must not trigger the card's navigation.
 */
import { test, expect } from './fixtures'

test.describe('Landing card row scroll', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/')
    await page.waitForSelector('[data-testid="landing-periods"]', { state: 'visible' })
  })

  test('mouse drag scrolls the card row without navigating', async ({ page }) => {
    const row = page.locator('[data-testid="landing-periods"]')
    const box = await row.boundingBox()
    if (!box) throw new Error('card row not found')
    const y = box.y + box.height / 2
    await page.mouse.move(box.x + box.width * 0.7, y)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * 0.4, y, { steps: 10 })
    await page.mouse.up()
    expect(await row.evaluate(el => el.scrollLeft)).toBeGreaterThan(50)
    await expect(page).toHaveURL(/\/$/)
  })

  test('"Scroll to explore" advances the card row', async ({ page }) => {
    const row = page.locator('[data-testid="landing-periods"]')
    await page.locator('.scroll-btn').click()
    await expect.poll(() => row.evaluate(el => el.scrollLeft)).toBeGreaterThan(100)
  })
})
