/**
 * Keyboard operability on the showcase: 2.4.1, 2.4.3 and 2.4.7.
 *
 *   the skip link is the first stop, and it works
 *   every focusable control shows something when it takes focus
 *   Shift+Tab retraces the path Tab took
 *
 * The full sweep of the tab order is in tab-order.spec.mjs, which needs the
 * trace recorder off and can only say so at the top of a file of its own.
 *
 * The focus indicator is checked twice over, because either check alone lies.
 * The computed style has to change when the element takes focus, which catches
 * `outline: none` with nothing put back. And the pixels inside the control's box
 * have to actually change, which catches an indicator that is declared but
 * painted in the same colour as what it sits on.
 */
import { test, expect } from '@playwright/test'
import { SITE_PAGES, THEMES, VIEWPORTS } from '../src/showcase.mjs'
import { open } from '../src/open.mjs'
import { focusIndicatorReport } from '../src/probes.mjs'
import { focusStop } from './support.mjs'

for (const showcasePage of SITE_PAGES) {
  test.describe(showcasePage.name, () => {
    for (const theme of THEMES) {
      test(`keyboard: the skip link is the first stop and reaches main (${theme.name})`, async ({
        page,
      }) => {
        await open(page, { url: showcasePage.url, theme, viewport: VIEWPORTS[2] })

        await page.keyboard.press('Tab')
        const first = await focusStop(page)

        expect(
          first.element,
          `the first Tab stop on ${showcasePage.path} is ${first.element} rather than the skip ` +
            `link. 2.4.1 requires the bypass mechanism to come first, or it bypasses nothing.`,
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

      test(`keyboard: every focusable control has a focus indicator (${theme.name})`, async ({
        page,
      }) => {
        await open(page, { url: showcasePage.url, theme, viewport: VIEWPORTS[2] })

        // :focus-visible is heuristic in Chromium and matches once the user has
        // interacted by keyboard. Without this the probe's programmatic focus
        // would not match it on buttons and links, and every one of them would
        // look like it had no ring.
        await page.keyboard.press('Tab')

        const report = await page.evaluate(focusIndicatorReport)

        expect(report.total, 'no focusable controls were found, so the probe is broken').toBeGreaterThan(5)
        expect(
          report.failures,
          `${report.failures.length} of ${report.total} control(s) on ${showcasePage.path} show no ` +
            `visible change when focused (2.4.7):\n    ${report.failures.join('\n    ')}`,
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
        await open(page, { url: showcasePage.url, theme, viewport: VIEWPORTS[2] })
        await page.keyboard.press('Tab')

        const samples = [
          '.wsu-skip-link',
          '.wsu-app-bar__item',
          '.wsu-btn--icon',
          '.wsu-sidebar__link',
          '.wsu-tabs__tab',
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

        expect(
          failures,
          `focus indicator failures on ${showcasePage.path}:\n    ${failures.join('\n    ')}`,
        ).toEqual([])
      })

      /**
       * Shift+Tab must retrace the same path. A one-way tab order strands a
       * keyboard user who overshoots, and it is a common consequence of moving
       * focus programmatically on blur.
       */
      test(`keyboard: Shift+Tab retraces the tab order (${theme.name})`, async ({ page }) => {
        await open(page, { url: showcasePage.url, theme, viewport: VIEWPORTS[2] })

        const forward = []
        for (let i = 0; i < 12; i++) {
          await page.keyboard.press('Tab')
          const stop = await focusStop(page)
          if (stop.isBody) break
          forward.push(stop.id)
        }

        const backward = []
        for (let i = 0; i < forward.length - 1; i++) {
          await page.keyboard.press('Shift+Tab')
          const stop = await focusStop(page)
          if (stop.isBody) break
          backward.push(stop.id)
        }

        expect(
          backward,
          `Shift+Tab does not retrace the forward tab order on ${showcasePage.path}`,
        ).toEqual(forward.slice(0, -1).reverse())
      })
    }

  })
}
