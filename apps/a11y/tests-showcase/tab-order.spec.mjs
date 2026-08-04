/**
 * The whole tab order, end to end: 2.1.1, 2.1.2, 2.4.3 and 2.4.11.
 *
 * Tab until focus leaves the document, and check every stop on the way:
 *
 *   focus keeps moving, rather than standing still on one control
 *   it eventually leaves the page rather than looping inside part of it
 *   every stop has a box on screen, because landing on an invisible control is
 *     a 2.4.3 failure that is easy to ship and hard to notice
 *
 * The sweep walks into the live previews, because a visitor's Tab key does. A
 * component that traps focus inside a preview frame traps it on this page, and
 * the page has no way to hand it back.
 *
 * A file of its own because of the last line in it. The trace recorder
 * snapshots the DOM on every action, and the component gallery is 270 stops, so
 * recording turns a four second sweep into a minute and puts it within reach of
 * the timeout on a slower machine. Playwright will only take that setting at the
 * top of a file. What a reader of a failure here needs is which stop and which
 * criterion, and the message carries both; a thousand snapshots of a Tab key is
 * not a diagnosis. Every other gate in this directory keeps its trace, and the
 * failure screenshot is still taken here.
 */
import { test, expect } from '@playwright/test'
import { SITE_PAGES, THEMES, VIEWPORTS } from '../src/showcase.mjs'
import { open } from '../src/open.mjs'
import { focusStop } from './support.mjs'

test.use({ trace: 'off' })

/**
 * Generous, because the component gallery is a genuinely long page: 270 stops at
 * 1440px, seven preview documents included. It is a bound on a trap rather than
 * a budget for the page, so it is set well past the longest honest tab order and
 * still finite.
 */
const MAX_TABS = 600

for (const showcasePage of SITE_PAGES) {
  test.describe(showcasePage.name, () => {
    for (const theme of THEMES) {
      test(`keyboard: every stop is on screen and focus never sticks (${theme.name})`, async ({
        page,
      }) => {
        await open(page, { url: showcasePage.url, theme, viewport: VIEWPORTS[2] })

        const seen = []
        const problems = []

        for (let i = 0; i < MAX_TABS; i++) {
          await page.keyboard.press('Tab')
          const stop = await focusStop(page)

          // Focus has left the document and the browser chrome now has it. That
          // is the correct end of a page with no trap.
          if (stop.isBody) break

          if (seen.length && seen[seen.length - 1] === stop.id) {
            problems.push(`${stop.element}: focus did not move, which is a keyboard trap (2.1.2)`)
            break
          }
          seen.push(stop.id)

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
          `focus never left ${showcasePage.path} after ${MAX_TABS} tabs, which is a keyboard trap ` +
            `(2.1.2)`,
        ).toBeLessThan(MAX_TABS)
        expect(
          problems,
          `${problems.length} keyboard problem(s) on ${showcasePage.path}:\n    ` +
            problems.join('\n    '),
        ).toEqual([])
      })
    }
  })
}
