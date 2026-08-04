/**
 * WCAG 1.4.3 Contrast, measured against the pixels that were painted rather
 * than against the ones the stylesheet declared.
 *
 * axe resolves a background by walking up looking for `background-color`. An
 * element painted with a gradient has none, so that walk finds nothing, and axe
 * treats the text as unmeasurable and moves on. It does not fail, it does not
 * warn in this configuration, and the run stays green. Text on the official
 * university footer sat at 1.30:1 through every green run this suite has ever
 * produced, and a person reading the page found it.
 *
 * So the background is read off the page as painted. The glyphs are made
 * transparent, the page is photographed, and the pixels the text was sitting on
 * are read straight out of that photograph. A gradient, a photograph, a stack of
 * half-transparent boxes and a plain colour all answer the same question the
 * same way, because at that point they are all just pixels.
 *
 * Only the glyph fill and the underline are taken away, never `color` itself,
 * so a border or a background drawn in `currentColor` is untouched and still
 * painted where it was. The page under the camera is the page.
 *
 * Both themes, because the failure this exists for was in one of them only.
 * Three viewports, because a gradient is worst at one end and which end the text
 * lands on depends on how the text wrapped.
 */
import { test, expect } from '@playwright/test'
import { PAGES, THEMES, VIEWPORTS } from '../src/apps.mjs'
import { open } from '../src/open.mjs'
import { paintedContrastReport } from '../src/probes.mjs'

/**
 * Photograph the page with the text taken out of it.
 *
 * `-webkit-text-fill-color` rather than `color`, deliberately. `color` is
 * inherited by borders, outlines, SVG fills and anything using `currentColor`,
 * so setting it would repaint parts of the background this is trying to
 * measure. The fill affects the glyphs and nothing else. The underline is a
 * separate property and is taken with it, because an underline sits inside the
 * text's own box and would otherwise be read as the background behind it.
 */
async function paintWithoutText(page) {
  await page.evaluate(() => scrollTo(0, 0))

  const hide = await page.addStyleTag({
    content: `*, *::before, *::after {
      -webkit-text-fill-color: transparent !important;
      text-decoration-color: transparent !important;
    }`,
  })

  const shot = await page.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide' })
  await hide.evaluate((node) => node.remove())

  return `data:image/png;base64,${shot.toString('base64')}`
}

const format = (failures) =>
  failures
    .map(
      (f) =>
        `    ${f.ratio}:1 needs ${f.required}:1 at ${f.at}\n` +
        `      ${f.element} "${f.text}"\n` +
        `      ${f.fontPx}px ${f.colour} on the painted ${f.background}`,
    )
    .join('\n')

for (const p of PAGES) {
  test.describe(p.name, () => {
    for (const theme of THEMES) {
      for (const viewport of VIEWPORTS) {
        test(`contrast against the painted background: ${theme.name} at ${viewport.name}px`, async ({
          page,
        }) => {
          await open(page, { url: p.url, theme, viewport })

          const report = await page.evaluate(paintedContrastReport, {
            image: await paintWithoutText(page),
          })

          /**
           * The photograph and the layout agree.
           *
           * Every sample whose background the stylesheet can resolve on its own,
           * an unbroken stack of opaque solid colours, is compared against the
           * pixel that was read for it. If those disagree then the image is not
           * lined up with the document and every ratio below is measured from
           * the wrong place, which is worth failing over on its own: a check
           * reading the wrong pixels reports no failures just as convincingly as
           * a page with none.
           */
          expect(
            report.alignment.aligned,
            `only ${report.alignment.aligned} sample(s) could be checked against the stylesheet, ` +
              `which is not enough to trust the rest`,
          ).toBeGreaterThan(20)
          expect(
            report.alignment.misaligned,
            `the screenshot and the layout disagree at ${report.alignment.misaligned} of ` +
              `${report.alignment.aligned + report.alignment.misaligned} checkable sample(s), so ` +
              `every ratio here was read from the wrong pixels:\n` +
              report.alignment.drift
                .map((d) => `    ${d.element} at ${d.at}: CSS says ${d.declared}, image has ${d.painted}`)
                .join('\n'),
          ).toBeLessThanOrEqual(
            Math.floor((report.alignment.aligned + report.alignment.misaligned) * 0.02),
          )

          expect(report.samples, 'no text was measured at all').toBeGreaterThan(100)

          /**
           * The exclusions stayed small.
           *
           * Text that is not painted cannot be measured against what is behind
           * it, so text delivered only to a screen reader, and text in a
           * control that is switched off, are left out. That is the one place
           * this check could rot into uselessness without anyone noticing, by
           * quietly excluding more and more until it measures a heading and a
           * paragraph. So the excluded share is bounded here, in the open.
           */
          expect(
            report.skipped.screenReaderOnly + report.skipped.inactive,
            `${report.skipped.screenReaderOnly + report.skipped.inactive} run(s) of text were ` +
              `left out against ${report.measured} measured, which is too much of the page to ` +
              `be excusing`,
          ).toBeLessThan(report.measured)

          expect(
            report.failures,
            `${report.failureCount} run(s) of text on ${p.name} (${theme.name}, ` +
              `${viewport.width}px) fail 1.4.3 against what is actually painted behind ` +
              `them:\n${format(report.failures)}`,
          ).toEqual([])
        })
      }
    }
  })
}
