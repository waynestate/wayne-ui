/**
 * WCAG 1.4.4 Resize Text, and 1.4.10 Reflow at 400%.
 *
 * Browser zoom is emulated the only way it can be measured deterministically. A
 * 1280px window at 200% has a 640px CSS viewport, and at 400% a 320px one. That
 * is the same arithmetic the browser does, and it is why 1.4.10's "320 CSS px"
 * and "400% of 1280" are the same requirement written down twice.
 *
 * Two things are asserted at each level: that the page does not scroll
 * horizontally, and that nothing is clipped. The second is the one that catches
 * real damage. A bar with a fixed height and overflow:hidden looks correct until
 * the text inside it grows, and then the text is simply gone, with no scrollbar
 * and no way to reach it.
 */
import { test, expect } from '@playwright/test'
import { PAGES, THEMES } from '../src/apps.mjs'
import { open } from '../src/open.mjs'
import { reflowReport, clippingReport } from '../src/probes.mjs'

const BASE = { width: 1280, height: 1024 }

const LEVELS = [
  { name: '200%', factor: 2 },
  { name: '400%', factor: 4 },
]

for (const p of PAGES) {
  test.describe(p.name, () => {
    for (const theme of THEMES) {
      for (const level of LEVELS) {
        test(`zoom ${level.name}: no horizontal scroll, nothing clipped (${theme.name})`, async ({
          page,
        }) => {
          const viewport = {
            name: level.name,
            width: Math.round(BASE.width / level.factor),
            height: Math.round(BASE.height / level.factor),
          }
          await open(page, { url: p.url, theme, viewport })

          const reflow = await page.evaluate(reflowReport)

          expect(
            reflow.offenders,
            `at ${level.name} zoom, ${reflow.offenderCount} element(s) overflow the viewport:` +
              reflow.offenders.map((o) => `\n    ${o.element} is ${o.overflowBy}px past`).join(''),
          ).toEqual([])

          expect(
            reflow.horizontalScrollBy,
            `at ${level.name} zoom (${viewport.width}px viewport) the document scrolls ` +
              `${reflow.horizontalScrollBy}px horizontally`,
          ).toBeLessThanOrEqual(0)

          const clipped = await page.evaluate(clippingReport)
          expect(
            clipped.offenders,
            `at ${level.name} zoom, ${clipped.offenderCount} container(s) clip their own content. ` +
              `That text is unreachable rather than merely off screen:` +
              clipped.offenders
                .map(
                  (o) =>
                    `\n    ${o.element}\n      overflow ${o.overflow}, ` +
                    `clipped ${o.clippedX}x${o.clippedY}px`,
                )
                .join(''),
          ).toEqual([])
        })
      }
    }
  })
}
