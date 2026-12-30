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

  test('the canvas is as tall as its rows: the page scrolls and the year row stays in view', async ({ page }) => {
    // A laptop screen, where a canvas with a height of its own showed a quarter of its rows.
    await page.setViewportSize({ width: 1440, height: 900 })
    const scroll = page.locator('.tlx-scroll')
    expect(await scroll.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0)
    // The period opens at its heading, on the first row of people.
    await expect(page.locator('.tlx-heading h1')).toBeInViewport()
    expect(await scroll.evaluate((el) => el.querySelector('.tlx-person')!.getBoundingClientRect().bottom < innerHeight)).toBe(true)
    await page.locator('.tlx-main').evaluate((el) => el.scrollTo({ top: el.scrollHeight }))
    await expect(page.locator('.tlx-heading h1')).not.toBeInViewport()
    await expect(page.locator('.tlx-years')).toBeInViewport()
  })

  test('hovering a person shows their age at the year under the mouse', async ({ page }) => {
    const moses = page.locator('.tlx-person[data-slug="moses"]')
    const age = page.locator('[data-testid="explorer-age"]')
    // Scrolling hides the label, so the bar is brought into view before the mouse moves.
    await moses.scrollIntoViewIfNeeded()
    // Moses 1526–1406 BC: the bar's width is his 120 years.
    const perYear = (await moses.boundingBox())!.width / 120
    await moses.hover({ position: { x: 1, y: 24 } })
    await expect(age).toHaveText(/მოსე.*\b0\b.*1526/)
    await moses.hover({ position: { x: 45.5 * perYear, y: 24 } })
    await expect(age).toHaveText(/მოსე.*\b45\b.*1481/)
    await page.mouse.move(0, 0)
    await expect(age).toHaveCount(0)
  })

  test('clicking a person selects it and fills the details panel', async ({ page }) => {
    const moses = page.locator('.tlx-person[data-slug="moses"]')
    await moses.scrollIntoViewIfNeeded()
    await moses.click()
    await expect(moses).toHaveClass(/is-selected/)
    await expect(page.locator('.tlx-point.is-selected')).toHaveCount(0)
    await expect(page.locator('[data-testid="explorer-details"] h2')).toHaveText('მოსე')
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

  test('the statistics view counts the period and returns to the timeline', async ({ page }) => {
    await page.click('[data-testid="explorer-stats-open"]')
    await expect(page.locator('.tlx-canvas')).toHaveCount(0)
    // Egypt to Canaan holds 12 people and 7 events.
    await expect(page.locator('[data-testid="explorer-stats-people"]')).toHaveText('12')
    await expect(page.locator('[data-testid="explorer-stats-events"]')).toHaveText('7')
    await expect(page.locator('.tlx-bars li:not(.tlx-bars-axis)')).toHaveCount(12)
    await page.click('[data-testid="explorer-notes-action"]')
    await expect(page.locator('[data-testid="explorer-stats"]')).toHaveCount(0)
    await expect(page.locator('.tlx-person[data-slug="moses"]')).toHaveCount(1)
  })

  test('another view drops the canvas controls and keeps one way back', async ({ page }) => {
    await page.click('[data-testid="explorer-stats-open"]')
    await expect(page.locator('.tlx-controls button')).toHaveCount(1)
    await page.click('[data-testid="explorer-timeline"]')
    await expect(page.locator('.tlx-canvas')).toHaveCount(1)
    await expect(page.locator('[data-testid="explorer-filter-all"]')).toBeVisible()
  })

  test('the statistics view is in the URL, so a reload keeps it', async ({ page }) => {
    await page.click('[data-testid="explorer-stats-open"]')
    await expect(page).toHaveURL(/view=statistics/)
    await page.reload()
    await expect(page.locator('[data-testid="explorer-stats"]')).toHaveCount(1)
  })

  test('the filters popover narrows the canvas to a year range', async ({ page }) => {
    await page.click('[data-testid="explorer-filters-open"]')
    // A bare number takes the period's era (BC here); a suffix is read as written.
    await page.fill('[data-testid="explorer-filter-from"]', '1500')
    await page.fill('[data-testid="explorer-filter-to"]', '1480 BC')
    await page.click('[data-testid="explorer-filter-apply"]')
    await expect(page.locator('[data-testid="explorer-filters"]')).toHaveCount(0)
    await expect(page.locator('.tlx-point')).toHaveCount(1)
    await expect(page.locator('.tlx-point[data-slug="moses-flees"]')).toHaveCount(1)
    // Moses was alive in those years; Joshua was not born yet.
    await expect(page.locator('.tlx-person[data-slug="moses"]')).toHaveCount(1)
    await expect(page.locator('.tlx-person[data-slug="joshua"]')).toHaveCount(0)
  })

  test('a region filter hides the other regions, travels in the share link and ends with the period', async ({ page }) => {
    await page.click('[data-testid="explorer-filters-open"]')
    await page.selectOption('[data-testid="explorer-filter-region"]', 'sinai')
    await page.click('[data-testid="explorer-filter-apply"]')
    await expect(page.locator('.tlx-point[data-slug="moses-flees"]')).toHaveCount(1)
    await expect(page.locator('.tlx-point[data-slug="exodus-and-the-red-sea-crossing"]')).toHaveCount(0)

    await page.click('[data-testid="explorer-saved-open"]')
    const link = await page.inputValue('[data-testid="explorer-share-link"]')
    expect(link).toContain('region=sinai')
    await page.goto(link)
    await expect(page.locator('.tlx-point[data-slug="moses-flees"]')).toHaveCount(1)
    await expect(page.locator('.tlx-point[data-slug="exodus-and-the-red-sea-crossing"]')).toHaveCount(0)
    await expect(page).toHaveURL(/\/explore\/egypt-to-canaan$/)

    await page.locator('.tlx-overview-periods a').last().click()
    await expect(page.locator('.tlx-point[data-slug="israel-enters-canaan"]')).toHaveCount(1)
  })

  test('the details panel maps the region of an entry, and shows none without a region', async ({ page }) => {
    await page.goto('/explore/egypt-to-canaan?sel=moses')
    await expect(page.locator('[data-testid="explorer-region"]')).toContainText('სინა და მიდიანი')
    await expect(page.locator('[data-testid="explorer-map"]')).toBeVisible()
    await page.goto('/explore/first-generation?sel=adam')
    await expect(page.locator('[data-testid="explorer-details"] h2')).toHaveText('ადამი')
    await expect(page.locator('[data-testid="explorer-region"]')).toHaveCount(0)
  })

  test('the filters popover refuses text that is not a year', async ({ page }) => {
    await page.click('[data-testid="explorer-filters-open"]')
    await page.fill('[data-testid="explorer-filter-from"]', 'soon')
    await expect(page.locator('[data-testid="explorer-filter-apply"]')).toBeDisabled()
  })

  test('full screen strips the page down to the canvas and its filters', async ({ page }) => {
    await page.click('[data-testid="explorer-fullscreen"]')
    await expect(page.locator('.tlx-frame.is-fullscreen')).toHaveCount(1)
    await expect(page.locator('.tlx-sidebar')).toBeHidden()
    await expect(page.locator('.tlx-canvas')).toBeVisible()
    await page.click('[data-testid="explorer-fullscreen-exit"]')
    await expect(page.locator('.tlx-frame.is-fullscreen')).toHaveCount(0)
    await expect(page.locator('.tlx-sidebar')).toBeVisible()
  })

  test('the chronology hint opens notes on how dates are shown', async ({ page }) => {
    await page.click('[data-testid="explorer-dating-open"]')
    await expect(page.locator('[data-testid="explorer-notes-dating"]')).toHaveCount(1)
    await page.click('[data-testid="explorer-notes-action"]')
    await expect(page.locator('[data-testid="explorer-details"]')).toHaveCount(1)
  })

  test('an event that lasts draws a line to its end year', async ({ page }) => {
    await page.goto('/explore/revelation-prophecies')
    await page.waitForSelector('.tlx-point')
    await expect(page.locator('.tlx-point-span').first()).toBeVisible()
  })

  test('the classic menu links to the Explorer view of the period on screen', async ({ page }) => {
    await page.goto('/period/the-judges')
    await page.click('[data-testid="explorer-link"]')
    await expect(page).toHaveURL(/\/explore\/the-judges$/)
  })

  test('a person shows their family, and the tree follows the relative picked in it', async ({ page }) => {
    const moses = page.locator('.tlx-person[data-slug="moses"]')
    await moses.scrollIntoViewIfNeeded()
    await moses.click()
    // Amram is the parent with an entry; Miriam and Aaron share him.
    await expect(page.locator('[data-testid="explorer-family-list"] li')).toHaveText([/ამრამი/, /მირიამი/, /აარონი/])
    await expect(page.locator('.tlx-person.is-family')).toHaveCount(3)

    await page.click('[data-testid="explorer-family-open"]')
    await expect(page.locator('.tlx-tree-row [aria-current]')).toHaveText(/მოსე/)
    await page.click('.tlx-tree-row [data-slug="aaron"]')
    await expect(page.locator('.tlx-tree-row [aria-current]')).toHaveText(/აარონი/)
    // Aaron's son is in the row after his own.
    await expect(page.locator('.tlx-tree').last().locator('[data-slug="eleazar"]')).toHaveCount(1)
    await page.click('[data-testid="explorer-notes-action"]')
    await expect(page.locator('[data-testid="explorer-details"] h2')).toHaveText('აარონი')
  })

  test('the full genealogy lists every recorded generation and follows the person picked in it', async ({ page }) => {
    const moses = page.locator('.tlx-person[data-slug="moses"]')
    await moses.scrollIntoViewIfNeeded()
    await moses.click()
    await page.click('[data-testid="explorer-family-open"]')
    await page.click('[data-testid="explorer-genealogy-open"]')
    await expect(page).toHaveURL(/view=genealogy&q=moses$/)
    await expect(page.locator('[data-testid="explorer-genealogy-ancestors"] [data-slug]')).toHaveText(['ამრამი'])
    // The tree stays beside the page; a sibling picked in it becomes the page's person.
    await page.click('.tlx-tree-row [data-slug="aaron"]')
    await expect(page.locator('[data-testid="explorer-genealogy"] h2')).toHaveText('აარონი')
    await expect(page.locator('[data-testid="explorer-genealogy-descendants"] [data-slug="eleazar"]')).toHaveCount(1)

    // A long line in another period, opened from its link alone.
    await page.goto('/explore/united-kingdom?view=genealogy&q=david')
    const ancestors = page.locator('[data-testid="explorer-genealogy-ancestors"] [data-slug]')
    await expect(ancestors.first()).toHaveAttribute('data-slug', 'jesse')
    await expect(ancestors.last()).toHaveAttribute('data-slug', 'adam')
    // Jacob's dates end with his age, "(147)": the table leaves it to the column beside them.
    await expect(page.locator('[data-testid="explorer-genealogy-ancestors"] td', { hasText: '(147)' })).toHaveCount(0)
    await expect(page.locator('[data-testid="explorer-genealogy-ancestors"] td', { hasText: '147' })).toHaveCount(1)
    await expect(page.locator('.tlx-tree-row [aria-current]')).toHaveText(/დავითი/)
    // Jesse belongs to the period before: the page moves there with him.
    await ancestors.first().click()
    await expect(page).toHaveURL(/\/explore\/the-judges\?view=genealogy&q=jesse$/)
    await expect(page.locator('[data-testid="explorer-genealogy"] h2')).toHaveText('იესე')
    // Back to details returns to the timeline with him selected.
    await page.click('[data-testid="explorer-notes-action"]')
    await expect(page).toHaveURL(/\/explore\/the-judges$/)
    await expect(page.locator('[data-testid="explorer-details"] h2')).toHaveText('იესე')
  })

  test('on a phone the navigation is a drawer and the details follow the canvas', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.locator('.tlx-sidebar')).toBeHidden()
    await expect(page.locator('[data-testid="explorer-details"]')).toBeVisible()
    // Nothing is wider than the screen.
    expect(await page.locator('.tlx').evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)

    await page.click('[data-testid="explorer-menu"]')
    await expect(page.locator('.tlx-sidebar')).toBeVisible()
    await page.click('.tlx-nav-item[href$="/explore/the-judges"]')
    await expect(page).toHaveURL(/\/explore\/the-judges$/)
    await expect(page.locator('.tlx-sidebar')).toBeHidden()
  })

  test('comparing two people charts both lives and counts the years they shared', async ({ page }) => {
    const moses = page.locator('.tlx-person[data-slug="moses"]')
    await moses.scrollIntoViewIfNeeded()
    await moses.click()
    await page.click('[data-testid="explorer-compare-open"]')
    await expect(page.locator('.tlx-compare-row')).toHaveCount(2)
    // The first partner is whoever shared the most years: Miriam, Moses' sister. The connection is named, not shown as a message key.
    await expect(page.locator('[data-testid="explorer-compare-connection"]')).not.toContainText('explorer.')
    await page.selectOption('[data-testid="explorer-compare-pick"]', 'joshua')
    // Moses 1526–1406 BC and Joshua 1468–1358 BC were both alive for 62 years.
    await expect(page.locator('[data-testid="explorer-compare-overlap"]')).toContainText('62')
    await page.click('[data-testid="explorer-notes-action"]')
    await expect(page.locator('.tlx-person[data-slug="moses"].is-selected')).toHaveCount(1)
  })

  test('compare opened without a person offers the period\'s people to start from', async ({ page }) => {
    // The period opens on an event, so nobody is selected yet.
    await page.goto('/explore/egypt-to-canaan?view=compare')
    await expect(page.locator('.tlx-compare-row')).toHaveCount(0)
    await page.click('[data-testid="explorer-compare"] .tlx-pill[data-slug="moses"]')
    // Moses becomes the selected person, compared with whoever shared the most years: Miriam.
    await expect(page.locator('.tlx-compare-row')).toHaveCount(2)
    await expect(page.locator('[data-testid="explorer-compare-connection"]')).toHaveCount(1)
  })

  test('zooming out past the canvas shows every period, and a period block opens it', async ({ page }) => {
    for (let i = 0; i < 3; i++) await page.click('[data-testid="explorer-zoom-out"]')
    await expect(page.locator('[data-testid="explorer-periods"]')).toHaveCount(1)
    await expect(page.locator('[data-testid="explorer-zoom"]')).toHaveText('25%')
    await expect(page.locator('.tlx-scale-row a')).toHaveCount(13)
    await page.click('.tlx-scale-row a >> nth=0')
    await expect(page).toHaveURL(/\/explore\/first-generation$/)
    await expect(page.locator('.tlx-canvas')).toHaveCount(1)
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
    // Each period shows the years it spans; the last one is open-ended.
    await expect(page.locator('.tlx-nav-item[href$="/explore/united-kingdom"] small')).toHaveText(/^1100–930 /)
    await expect(page.locator('.tlx-nav-item small').last()).toHaveText(/^1840 .*–$/)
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

  test('saving an entry lists it in the saved view, under its period', async ({ page }) => {
    const save = page.locator('.tlx-details-top button')
    await save.click()
    await expect(save).toHaveAttribute('aria-pressed', 'true')
    await page.click('[data-testid="explorer-saved-open"]')
    await expect(page).toHaveURL(/view=saved/)
    await expect(page.locator('.tlx-collection')).toHaveCount(1)
    await page.click('.tlx-collection .tlx-pill')
    await expect(page.locator('.tlx-canvas')).toHaveCount(1)
  })

  test('Enter in the search box opens the results as a page', async ({ page }) => {
    await page.fill('[data-testid="explorer-search"]', 'Moses')
    await page.press('[data-testid="explorer-search"]', 'Enter')
    await expect(page).toHaveURL(/view=search&q=Moses/)
    await expect(page.locator('.tlx-results li')).toHaveCount(4)
    // The first result fills the details panel.
    await expect(page.locator('[data-testid="explorer-details"] h2')).toHaveText('მოსე')
    await page.click('[data-testid="explorer-search-people"]')
    await expect(page.locator('.tlx-results li')).toHaveCount(1)
    await page.click('[data-testid="explorer-search-events"]')
    await expect(page.locator('[data-testid="explorer-details"] h2')).not.toHaveText('მოსე')
    await page.click('.tlx-result-view >> nth=0')
    await expect(page).toHaveURL(/\/explore\/egypt-to-canaan$/)
    await expect(page.locator('.tlx-point.is-selected')).toHaveCount(1)
  })

  test('the share link reopens the period with the same selection, zoom and filter', async ({ page }) => {
    const moses = page.locator('.tlx-person[data-slug="moses"]')
    await moses.scrollIntoViewIfNeeded()
    await moses.click()
    await page.click('[data-testid="explorer-zoom-in"]')
    await page.click('[data-testid="explorer-filter-people"]')
    await page.click('[data-testid="explorer-saved-open"]')
    const link = await page.inputValue('[data-testid="explorer-share-link"]')
    expect(link).toContain('sel=moses')

    await page.goto(link)
    await expect(page.locator('.tlx-person[data-slug="moses"].is-selected')).toHaveCount(1)
    await expect(page.locator('[data-testid="explorer-zoom"]')).toHaveText('125%')
    await expect(page.locator('[data-testid="explorer-filter-people"]')).toHaveAttribute('aria-pressed', 'true')
    // Applied once: the address is clean again.
    await expect(page).toHaveURL(/\/explore\/egypt-to-canaan$/)
  })

  test('display settings apply at once and survive a reload', async ({ page }) => {
    await page.click('[data-testid="explorer-saved-open"]')
    await page.click('[data-testid="explorer-text-larger"]')
    await page.click('[data-testid="explorer-contrast"]')
    await page.click('[data-testid="explorer-calm"]')
    await page.reload()
    await expect(page.locator('.tlx.is-contrast.is-calm')).toHaveCount(1)
    await expect(page.locator('.tlx-frame')).toHaveCSS('zoom', '1.15')
    await expect(page.locator('[data-testid="explorer-text-larger"]')).toHaveAttribute('aria-pressed', 'true')
  })
})

test.describe('Explorer view on a touch screen', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

  test('tapping a person shows their age at the tapped year, until the next tap elsewhere', async ({ page }) => {
    await page.goto('/explore/egypt-to-canaan')
    const moses = page.locator('.tlx-person[data-slug="moses"]')
    const age = page.locator('[data-testid="explorer-age"]')
    // Scrolling hides the label, so the bar is brought into view before the tap.
    await moses.scrollIntoViewIfNeeded()
    // Moses 1526–1406 BC: the bar's width is his 120 years.
    const perYear = (await moses.boundingBox())!.width / 120
    await moses.tap({ position: { x: 45.5 * perYear, y: 24 } })
    await expect(age).toHaveText(/მოსე.*\b45\b.*1481/)
    await expect(moses).toHaveClass(/is-selected/)
    await page.locator('.tlx-band > .tlx-label').first().tap()
    await expect(age).toHaveCount(0)
  })
})
