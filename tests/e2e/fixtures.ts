import { test as base, expect, type Page } from '@playwright/test'

/**
 * 1x1 transparent PNG used to fulfill image requests in tests.
 *
 * The dataset has no pictures (issue #17), so no file exists under
 * `public/media/images/**`: a request falls through to Vite's SPA fallback
 * (200 + index.html), the browser fails to decode HTML as an image and
 * `DetailImages` drops it. Routing all image requests to a known-good PNG
 * lets the tests that give an entry pictures (see `withMedia`) show them.
 */
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGBgAAAABQABh6FO1AAAAABJRU5ErkJggg==',
  'base64',
)

/**
 * Shared test fixture for timeline-geo e2e specs.
 *
 * - Pre-seeds sessionStorage so the IntroSplash overlay (LandingPage.vue)
 *   never appears in tests — it normally blocks pointer events on first visit.
 * - Intercepts `/media/images/**` requests and returns a 1x1 PNG.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.addInitScript(() => {
      try {
        // Set up test storage ONCE per browser context. Subsequent navigations
        // would otherwise wipe state the test itself wrote (e.g. favorites added
        // mid-test then read after a back navigation). The marker lives in
        // sessionStorage so it persists across same-origin navigations.
        if (window.sessionStorage.getItem('__tl_test_init') === '1') return
        window.sessionStorage.setItem('__tl_test_init', '1')
        window.sessionStorage.setItem('tl-intro-seen', '1')
        window.localStorage.removeItem('tl-geo-favorites')
        window.localStorage.removeItem('tl-geo-favorites:entries')
      } catch {
        /* private browsing or storage disabled — splash will show, tests may need to dismiss */
      }
    })

    await page.route('**/media/images/**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'image/png',
        body: TINY_PNG,
      }),
    )

    await use(page)
  },
})

/**
 * Gives one entry pictures and videos for a test of the Images and Video
 * tabs: the dataset itself has none (issue #17). Call before `page.goto`.
 */
export async function withMedia(page: Page, slug: string, { images = 0, videos = 0 }) {
  const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1)
  await page.route(`**/data/details/${slug}.json`, async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      json: {
        ...(await response.json()),
        images: upTo(images).map((n) => ({ file: `test-${n}.jpg`, caption: `Picture ${n}` })),
        videos: upTo(videos).map((n) => ({ title: `Video ${n}`, caption: '', filename: 'media/videos/empty.mp4' })),
      },
    })
  })
}

export { expect }
