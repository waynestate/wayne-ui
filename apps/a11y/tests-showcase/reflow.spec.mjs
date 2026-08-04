/**
 * WCAG 1.4.10 Reflow, on the showcase.
 *
 * At 320 CSS pixels wide, content must be readable and operable without
 * scrolling in two directions. Vertical scrolling is expected. Horizontal is the
 * failure, and it is a layout fact rather than a markup fact, which is why axe
 * cannot see it and this needs a gate of its own.
 *
 * The showcase is the page most likely to fail this and least likely to be
 * checked for it, because it is full of wide things: token tables, code samples
 * and live previews of the components at full size.
 */
import { test, expect } from '@playwright/test'
import { SITE_PAGES, THEMES, VIEWPORTS } from '../src/showcase.mjs'
import { open } from '../src/open.mjs'
import { reflowReport } from '../src/probes.mjs'
import { openDrawer } from './support.mjs'

const NARROW = VIEWPORTS[0]

const list = (offenders) =>
  offenders
    .map(
      (offender) =>
        `\n    ${offender.element}\n      extends ${offender.overflowBy}px past the viewport ` +
        `(left ${offender.left}, right ${offender.right})`,
    )
    .join('')

for (const showcasePage of SITE_PAGES) {
  test.describe(showcasePage.name, () => {
    for (const theme of THEMES) {
      test(`reflow: no horizontal scrolling at 320px (${theme.name})`, async ({ page }) => {
        await open(page, { url: showcasePage.url, theme, viewport: NARROW })

        /**
         * Checked first and separately. Hiding the page's own horizontal
         * overflow makes every other assertion here pass while leaving the
         * content just as unreachable, and it is the one shortcut that would
         * turn this gate into a formality.
         */
        const clipping = await page.evaluate(() => {
          const of = (element) => getComputedStyle(element).overflowX
          return { html: of(document.documentElement), body: of(document.body) }
        })
        expect(
          [clipping.html, clipping.body],
          'the root or body clips its own horizontal overflow, which hides a reflow failure ' +
            'rather than fixing it',
        ).toEqual(['visible', 'visible'])

        const report = await page.evaluate(reflowReport)

        expect(
          report.offenders,
          `${report.offenderCount} element(s) overflow the 320px viewport on ` +
            `${showcasePage.path}:${list(report.offenders)}`,
        ).toEqual([])

        expect(
          report.horizontalScrollBy,
          `${showcasePage.path} scrolls ${report.horizontalScrollBy}px horizontally at 320px ` +
            `(scrollWidth ${report.documentScrollWidth}, viewport ${report.viewportWidth})`,
        ).toBeLessThanOrEqual(0)
      })

      test(`reflow: no horizontal scrolling with the drawer open at 320px (${theme.name})`, async ({
        page,
      }) => {
        await open(page, { url: showcasePage.url, theme, viewport: NARROW })
        await openDrawer(page)

        const report = await page.evaluate(reflowReport)

        expect(
          report.offenders,
          `${report.offenderCount} element(s) overflow the viewport with the drawer open on ` +
            `${showcasePage.path}:${list(report.offenders)}`,
        ).toEqual([])
        expect(
          report.horizontalScrollBy,
          `the drawer makes ${showcasePage.path} scroll ${report.horizontalScrollBy}px horizontally`,
        ).toBeLessThanOrEqual(0)
      })
    }
  })
}
