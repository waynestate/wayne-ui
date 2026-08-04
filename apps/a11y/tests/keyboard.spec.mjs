/**
 * Keyboard operability: 2.1.1, 2.1.2, 2.4.1, 2.4.3, 2.4.7 and 2.4.11.
 *
 * Tab through the whole page and check every stop:
 *
 *   the skip link is the first stop, and it works
 *   every stop has a box on screen, because landing on an invisible control is
 *     a 2.4.3 failure that is easy to ship and hard to notice
 *   focus keeps moving, and eventually leaves the page rather than looping
 *     inside part of it
 *   Shift+Tab retraces the same path
 *
 * The focus indicator is checked twice over, because either check alone lies.
 * The computed style has to change when the element takes focus, measured across
 * the element and its first few ancestors, which catches `outline: none` with
 * nothing put back while still accepting the seated-control pattern where a
 * wrapper draws the ring with :focus-within. And the pixels inside the control's
 * box have to actually change, which catches an indicator that is declared but
 * painted in the same colour as what it sits on, or drawn outside a clipping
 * ancestor. A text input's caret alone would satisfy the pixel check, which is
 * why the style check has to pass too.
 */
import { test, expect } from '@playwright/test'
import { PAGES, THEMES, VIEWPORTS } from '../src/apps.mjs'
import { open } from '../src/open.mjs'
import { focusReport, focusIndicatorReport } from '../src/probes.mjs'

const MAX_TABS = 150

for (const p of PAGES) {
  test.describe(p.name, () => {
    for (const theme of THEMES) {
      test(`keyboard: the skip link is the first stop and reaches main (${theme.name})`, async ({
        page,
      }) => {
        await open(page, { url: p.url, theme, viewport: VIEWPORTS[2] })

        await page.keyboard.press('Tab')
        const first = await page.evaluate(focusReport)
        expect(
          first.element,
          `the first Tab stop is ${first.element} rather than the skip link. 2.4.1 requires the ` +
            `bypass mechanism to come first, or it bypasses nothing.`,
        ).toContain('wsu-skip-link')

        // Hidden until focused, and it has to genuinely arrive on screen. A skip
        // link rendered behind the sticky bar technically exists and practically
        // does not.
        expect(first.hasBox, 'the skip link is focused but has no box').toBe(true)
        expect(
          first.rect.y,
          'the skip link is focused but still translated off the top of the page',
        ).toBeGreaterThanOrEqual(0)

        await page.keyboard.press('Enter')
        await expect(page.locator('main#main')).toBeFocused()
      })

      test(`keyboard: every stop is on screen and focus never sticks (${theme.name})`, async ({
        page,
      }) => {
        await open(page, { url: p.url, theme, viewport: VIEWPORTS[2] })

        const seen = []
        const problems = []

        for (let i = 0; i < MAX_TABS; i++) {
          await page.keyboard.press('Tab')
          const stop = await page.evaluate(focusReport)

          // Focus has left the document and the browser chrome now has it. That
          // is the correct end of a page with no trap.
          if (stop.isBody) break

          if (seen.length && seen[seen.length - 1] === stop.element) {
            problems.push(`${stop.element}: focus did not move, which is a keyboard trap (2.1.2)`)
            break
          }
          seen.push(stop.element)

          if (!stop.hasBox) {
            problems.push(`${stop.element}: focusable but has no box on screen (2.4.3)`)
          }
          if (!stop.withinViewportX) {
            problems.push(`${stop.element}: focusable but horizontally outside the viewport (2.4.11)`)
          }
        }

        expect(seen.length, 'nothing on the page is reachable by keyboard').toBeGreaterThan(5)
        expect(
          seen.length,
          `focus never left the page after ${MAX_TABS} tabs, which is a keyboard trap (2.1.2)`,
        ).toBeLessThan(MAX_TABS)
        expect(problems, `${problems.length} keyboard problem(s):\n    ${problems.join('\n    ')}`).toEqual(
          [],
        )
      })

      test(`keyboard: every focusable control has a focus indicator (${theme.name})`, async ({
        page,
      }) => {
        await open(page, { url: p.url, theme, viewport: VIEWPORTS[2] })

        // :focus-visible is heuristic in Chromium and matches once the user has
        // interacted by keyboard. Without this the probe's programmatic focus
        // would not match it on buttons and links, and every one of them would
        // look like it had no ring.
        await page.keyboard.press('Tab')

        const report = await page.evaluate(focusIndicatorReport)

        expect(report.total, 'no focusable controls were found, so the probe is broken').toBeGreaterThan(5)
        expect(
          report.failures,
          `${report.failures.length} of ${report.total} control(s) show no visible change when ` +
            `focused (2.4.7):\n    ${report.failures.join('\n    ')}`,
        ).toEqual([])
      })

      /**
       * The focus ring, measured in pixels rather than in computed styles.
       *
       * Sampled at a handful of controls rather than all of them, because each
       * one costs two clipped screenshots. The style check above covers every
       * control, and this is what stops a declared but invisible ring passing it.
       */
      test(`keyboard: the focus ring is actually painted (${theme.name})`, async ({ page }) => {
        await open(page, { url: p.url, theme, viewport: VIEWPORTS[2] })
        await page.keyboard.press('Tab')

        const samples = [
          '.wsu-app-bar__item',
          '.wsu-app-bar__search-field, .wsu-app-bar__search-trigger',
          '.wsu-btn--primary, .wsu-btn--outline',
          '.wsu-sidebar__link, .wsu-pagination__link',
          '.wsu-breadcrumbs__link',
        ]

        const failures = []
        for (const selector of samples) {
          const locator = page.locator(selector).first()
          if ((await locator.count()) === 0 || !(await locator.isVisible())) continue

          await locator.scrollIntoViewIfNeeded()
          // A slightly larger clip than the control, so a ring drawn outside the
          // border box is inside the comparison.
          const box = await locator.boundingBox()
          const clip = {
            x: Math.max(0, box.x - 8),
            y: Math.max(0, box.y - 8),
            width: box.width + 16,
            height: box.height + 16,
          }

          // Blurred rather than clicked elsewhere: a click would activate
          // whatever it landed on and change the page under the comparison.
          await page.evaluate(() => document.activeElement?.blur?.())
          const unfocused = await page.screenshot({ clip, animations: 'disabled', caret: 'hide' })

          await locator.focus()
          const focused = await page.screenshot({ clip, animations: 'disabled', caret: 'hide' })

          if (Buffer.compare(unfocused, focused) === 0) {
            failures.push(`${selector}: focusing it changed nothing on screen (2.4.7)`)
          }
        }

        expect(failures, `focus indicator failures:\n    ${failures.join('\n    ')}`).toEqual([])
      })

      /**
       * Shift+Tab must retrace the same path. A one-way tab order strands a
       * keyboard user who overshoots, and it is a common consequence of moving
       * focus programmatically on blur.
       */
      test(`keyboard: Shift+Tab retraces the tab order (${theme.name})`, async ({ page }) => {
        await open(page, { url: p.url, theme, viewport: VIEWPORTS[2] })

        const forward = []
        for (let i = 0; i < 12; i++) {
          await page.keyboard.press('Tab')
          const stop = await page.evaluate(focusReport)
          if (stop.isBody) break
          forward.push(stop.element)
        }

        const backward = []
        for (let i = 0; i < forward.length - 1; i++) {
          await page.keyboard.press('Shift+Tab')
          const stop = await page.evaluate(focusReport)
          if (stop.isBody) break
          backward.push(stop.element)
        }

        expect(backward, 'Shift+Tab does not retrace the forward tab order').toEqual(
          forward.slice(0, -1).reverse(),
        )
      })
    }
  })
}
