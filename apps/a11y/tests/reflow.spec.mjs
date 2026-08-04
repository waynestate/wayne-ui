/**
 * WCAG 1.4.10 Reflow.
 *
 * At 320 CSS pixels wide, content must be readable and operable without
 * scrolling in two directions. Vertical scrolling is expected. Horizontal is the
 * failure.
 *
 * axe cannot see this, because it is a layout fact rather than a markup fact,
 * which is exactly why it needs a gate of its own.
 */
import { test, expect } from '@playwright/test'
import { PAGES, THEMES, VIEWPORTS } from '../src/apps.mjs'
import { open } from '../src/open.mjs'
import { reflowReport } from '../src/probes.mjs'

const NARROW = VIEWPORTS[0]

const list = (offenders) =>
  offenders
    .map(
      (o) =>
        `\n    ${o.element}\n      extends ${o.overflowBy}px past the viewport ` +
        `(left ${o.left}, right ${o.right})`,
    )
    .join('')

for (const p of PAGES) {
  test.describe(p.name, () => {
    for (const theme of THEMES) {
      test(`reflow: no horizontal scrolling at 320px (${theme.name})`, async ({ page }) => {
        await open(page, { url: p.url, theme, viewport: NARROW })

        /**
         * Checked first and separately, because hiding the page's own horizontal
         * overflow makes every other assertion in this file pass while leaving
         * the content just as unreachable. It is the one shortcut that would
         * turn this gate into a formality.
         */
        const clipping = await page.evaluate(() => {
          const of = (el) => getComputedStyle(el).overflowX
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
          `${report.offenderCount} element(s) overflow the 320px viewport:${list(report.offenders)}`,
        ).toEqual([])

        expect(
          report.horizontalScrollBy,
          `the document scrolls ${report.horizontalScrollBy}px horizontally at 320px ` +
            `(scrollWidth ${report.documentScrollWidth}, viewport ${report.viewportWidth})`,
        ).toBeLessThanOrEqual(0)
      })

      test(`reflow: no horizontal scrolling with the drawer open at 320px (${theme.name})`, async ({
        page,
      }) => {
        await open(page, { url: p.url, theme, viewport: NARROW })

        const trigger = page.locator('[data-wsu-drawer-toggle]').first()
        expect(await trigger.isVisible(), 'the drawer trigger is not visible at 320px').toBe(true)

        await trigger.click()
        await expect(page.locator('.wsu-sidebar')).toBeVisible()

        const report = await page.evaluate(reflowReport)
        expect(
          report.offenders,
          `${report.offenderCount} element(s) overflow the viewport with the drawer open:` +
            list(report.offenders),
        ).toEqual([])
        expect(
          report.horizontalScrollBy,
          `the drawer makes the document scroll ${report.horizontalScrollBy}px horizontally`,
        ).toBeLessThanOrEqual(0)
      })
    }
  })
}
