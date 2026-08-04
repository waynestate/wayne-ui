/**
 * WCAG 1.4.12 Text Spacing.
 *
 * The user agent override in the success criterion, applied verbatim:
 *
 *   line height                at least 1.5 times the font size
 *   spacing after a paragraph  at least 2 times the font size
 *   letter spacing             at least 0.12 times the font size
 *   word spacing               at least 0.16 times the font size
 *
 * No loss of content or functionality. In practice that means two things, and
 * they are asserted separately because they fail for different reasons: text
 * must not be clipped by a container that stopped fitting it, and boxes must not
 * start sitting on top of each other.
 *
 * This is the criterion a fixed `height` breaks. WayneUI expresses control
 * heights as min-block-size in rem for exactly that reason, and this gate is
 * what keeps the next control honest.
 */
import { test, expect } from '@playwright/test'
import { PAGES, THEMES, VIEWPORTS } from '../src/apps.mjs'
import { open } from '../src/open.mjs'
import { clippingReport, overlapReport, reflowReport } from '../src/probes.mjs'

/**
 * The override stylesheet.
 *
 * `*` rather than a list of text elements, because the criterion is about what a
 * user's own stylesheet may do, and a user stylesheet does not know which of
 * your elements you consider text. Applied with !important and outside any
 * cascade layer, which is what a user agent extension does.
 */
const TEXT_SPACING = `
  * {
    line-height: 1.5 !important;
    letter-spacing: 0.12em !important;
    word-spacing: 0.16em !important;
  }
  p, li, dt, dd, blockquote, figcaption, h1, h2, h3, h4, h5, h6 {
    margin-block-end: 2em !important;
  }
`

for (const p of PAGES) {
  test.describe(p.name, () => {
    for (const theme of THEMES) {
      for (const viewport of VIEWPORTS) {
        test(`text spacing: no content lost or overlapping (${theme.name} at ${viewport.name}px)`, async ({
          page,
        }) => {
          await open(page, { url: p.url, theme, viewport })

          // Measured before, so that a failure can be attributed to the override
          // rather than to something that was already broken.
          const before = await page.evaluate(overlapReport)
          expect(
            before.offenders,
            'content already overlaps before the text-spacing override is applied, so fix that first:' +
              before.offenders.map((o) => `\n    ${o.a}\n    overlaps ${o.b} by ${o.overlap}`).join(''),
          ).toEqual([])

          await page.addStyleTag({ content: TEXT_SPACING })
          await page.evaluate(() => document.fonts.ready)

          const applied = await page.evaluate(() => {
            const el = document.querySelector('.wsu-page-header__title') ?? document.body
            const s = getComputedStyle(el)
            return { ratio: parseFloat(s.lineHeight) / parseFloat(s.fontSize) }
          })
          // If the override did not take, everything below passes for no reason.
          expect(applied.ratio, 'the text-spacing override did not apply').toBeCloseTo(1.5, 2)

          const clipped = await page.evaluate(clippingReport)
          expect(
            clipped.offenders,
            `${clipped.offenderCount} container(s) clip their content under the 1.4.12 override:` +
              clipped.offenders
                .map(
                  (o) =>
                    `\n    ${o.element}\n      overflow ${o.overflow}, ` +
                    `clipped ${o.clippedX}x${o.clippedY}px`,
                )
                .join(''),
          ).toEqual([])

          const overlapping = await page.evaluate(overlapReport)
          expect(
            overlapping.offenders,
            `${overlapping.offenderCount} pair(s) of in-flow siblings overlap under the 1.4.12 override:` +
              overlapping.offenders
                .map((o) => `\n    ${o.a}\n    overlaps ${o.b} by ${o.overlap}`)
                .join(''),
          ).toEqual([])

          // Wider letters and words are the most direct way to introduce
          // horizontal overflow, so the reflow assertion is repeated here.
          const reflow = await page.evaluate(reflowReport)
          expect(
            reflow.offenders,
            `${reflow.offenderCount} element(s) overflow the viewport under the 1.4.12 override:` +
              reflow.offenders.map((o) => `\n    ${o.element} is ${o.overflowBy}px past`).join(''),
          ).toEqual([])
          expect(
            reflow.horizontalScrollBy,
            `the text-spacing override introduces ${reflow.horizontalScrollBy}px of horizontal scrolling`,
          ).toBeLessThanOrEqual(0)
        })
      }
    }
  })
}
