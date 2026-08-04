/**
 * Visual regression for the chrome.
 *
 * Every visual defect found in this repository so far was invisible in the
 * source and obvious on screen, and several were only wrong in one theme. This
 * is that check, automated: the masthead, the app bar, the sidebar and the page
 * header, in both themes, at all three viewports.
 *
 * Only the chrome is captured, not whole pages. A full-page baseline changes
 * every time anyone edits example copy, and a baseline that changes constantly
 * gets updated without being looked at, which is worse than not having one.
 *
 * Only the two canonical templates are captured, because they are the markup
 * contract. That the other three consumer paths emit the same markup is settled
 * by contract/markup-contract.json and by the package test suites, which is a
 * stronger check than three sets of near-identical screenshots that can only be
 * compared against themselves. Those paths are still covered by every
 * accessibility gate in this directory.
 *
 * Baselines live in tests/visual.spec.mjs-snapshots. `--update-snapshots`
 * regenerates them, and the diff is the review.
 */
import { test, expect } from '@playwright/test'
import { CANONICAL_PAGES, THEMES, VIEWPORTS } from '../src/apps.mjs'
import { open } from '../src/open.mjs'

/**
 * The four regions, in the order a user meets them.
 *
 * `prepare` runs before the shot for regions that are not on screen at rest. The
 * sidebar is an overlay drawer below 48rem, and a screenshot of a
 * `display: none` element is not a screenshot of anything.
 */
const REGIONS = [
  { name: 'masthead', selector: '.wsuheader' },
  { name: 'app-bar', selector: '.wsu-app-bar' },
  {
    name: 'sidebar',
    selector: '.wsu-sidebar',
    async prepare(page) {
      const trigger = page.locator('[data-wsu-drawer-toggle]').first()
      if (await trigger.isVisible()) {
        await trigger.click()
        await expect(page.locator('.wsu-sidebar')).toBeVisible()
      }
    },
  },
  { name: 'page-header', selector: '.wsu-page-header' },
]

for (const p of CANONICAL_PAGES) {
  test.describe(p.name, () => {
    for (const theme of THEMES) {
      for (const viewport of VIEWPORTS) {
        for (const region of REGIONS) {
          test(`${region.name}: ${theme.name} at ${viewport.name}px`, async ({ page }) => {
            await open(page, { url: p.url, theme, viewport })

            const locator = page.locator(region.selector).first()
            if ((await locator.count()) === 0) {
              test.skip(true, `${region.selector} is not part of this template`)
            }

            await region.prepare?.(page)
            await expect(locator).toBeVisible()

            // Fonts and the ResizeObserver that publishes --wsu-app-bar-height
            // have both settled by the time open() returns. This is the last
            // thing that has not, and a half-loaded icon sprite is a diff.
            await page.waitForLoadState('networkidle')

            const slug = p.name.replace('/', '--')
            await expect(locator).toHaveScreenshot(
              `${slug}--${region.name}--${theme.name}--${viewport.name}.png`,
            )
          })
        }
      }
    }
  })
}
