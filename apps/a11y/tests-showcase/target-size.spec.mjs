/**
 * WCAG 2.5.8 Target Size (Minimum), with the spacing exception implemented.
 *
 * 24x24 CSS pixels, or an undersized target whose 24px circle intersects no
 * other target and no other undersized target's circle.
 *
 * The exception is not a convenience. The official Wayne State masthead carries
 * a login link, a search icon and a Warrior Strong lockup that are all smaller
 * than 24px and are not ours to restyle, and the showcase renders that masthead
 * in a live preview on /components/. A harness that only knew the 24x24 rule
 * would leave two options, fail forever or stop measuring the preview.
 *
 * The previews are measured rather than skipped. They are same-origin documents
 * at 1:1 scale, with no transform and no zoom, so a control inside one is a
 * control a visitor can put a finger on and the numbers mean what they say.
 */
import { test, expect } from '@playwright/test'
import { SITE_PAGES, THEMES, VIEWPORTS } from '../src/showcase.mjs'
import { open } from '../src/open.mjs'
import { targetSizeReport } from '../src/probes.mjs'
import { openDrawer } from './support.mjs'

const explain = (failures) =>
  failures
    .map(
      (failure) =>
        `\n    ${failure.where}: ${failure.name}\n      ${failure.width}x${failure.height}px, under ` +
        `24x24, and the spacing exception does not apply:` +
        failure.conflicts.map((conflict) => `\n        ${conflict.reason}: ${conflict.with}`).join(''),
    )
    .join('')

/**
 * Every document on the page, the one a visitor is reading and every preview
 * inside it. A frame that has navigated away mid-measurement is skipped rather
 * than failing the run, and the count below would notice if they all went.
 */
async function measureEverywhere(page) {
  const measurements = []

  for (const frame of page.frames()) {
    const report = await frame.evaluate(targetSizeReport).catch(() => null)
    if (!report) continue
    const where = frame === page.mainFrame() ? 'the page' : `preview ${frame.url().split('/').pop() || 'srcdoc'}`
    measurements.push({ where, report })
  }

  return measurements
}

for (const showcasePage of SITE_PAGES) {
  test.describe(showcasePage.name, () => {
    for (const theme of THEMES) {
      for (const viewport of VIEWPORTS) {
        test(`target size: every target is 24px or spaced (${theme.name} at ${viewport.name}px)`, async ({
          page,
        }) => {
          await open(page, { url: showcasePage.url, theme, viewport })

          const measurements = await measureEverywhere(page)
          const total = measurements.reduce((sum, measured) => sum + measured.report.total, 0)
          const failures = measurements.flatMap((measured) =>
            measured.report.failures.map((failure) => ({ ...failure, where: measured.where })),
          )

          expect(total, 'no interactive targets were found, so the probe is broken').toBeGreaterThan(5)
          expect(
            failures.map((failure) => `${failure.where}: ${failure.name}`),
            `${failures.length} of ${total} target(s) fail 2.5.8 on ${showcasePage.path} ` +
              `(${theme.name}, ${viewport.width}px):${explain(failures)}`,
          ).toEqual([])
        })
      }
    }

    /**
     * The drawer's own controls, in the state a user meets them. A close button
     * that only exists while the drawer is open is never measured by the pass
     * above, because it is display:none until then.
     */
    for (const theme of THEMES) {
      test(`target size: the open drawer's controls (${theme.name} at 320px)`, async ({ page }) => {
        await open(page, { url: showcasePage.url, theme, viewport: VIEWPORTS[0] })
        await openDrawer(page)

        const report = await page.evaluate(targetSizeReport)
        const failures = report.failures.map((failure) => ({ ...failure, where: 'the page' }))

        expect(
          failures.map((failure) => failure.name),
          `${failures.length} target(s) in the open drawer fail 2.5.8 on ${showcasePage.path}:` +
            explain(failures),
        ).toEqual([])
      })
    }
  })
}

/**
 * The spacing exception is load bearing, and this keeps it exercised.
 *
 * /templates/ runs the two application templates at full size in frames, and the
 * public one carries the official Wayne State masthead: a login link, a search
 * icon and a Warrior Strong lockup, all under 24px and none of them ours to
 * restyle. Three of its targets pass 2.5.8 through the spacing exception and no
 * other way.
 *
 * The gallery's own "Masthead" entry is WayneUI's `wsu-masthead` component and
 * not the vendored `.wsuheader`, so it is not the thing that exercises this and
 * naming it here would have left the branch untested while looking covered.
 *
 * If the count reaches zero, either the preview has gone or the probe has
 * stopped seeing it, and both would make every other assertion in this file pass
 * for the wrong reason.
 */
test.describe('the spacing exception', () => {
  const templates = SITE_PAGES.find((page) => page.name === 'site/templates')

  test('is genuinely exercised by the official masthead', async ({ page }) => {
    expect(templates, 'the templates page is missing from the matrix').toBeTruthy()
    await open(page, { url: templates.url, theme: THEMES[0], viewport: VIEWPORTS[2] })

    const masthead = page
      .frameLocator('iframe[src$="public-app.html"]')
      .locator('.wsuheader')
    await expect(masthead, 'the official masthead is not on the page').toBeVisible()

    const measurements = await measureEverywhere(page)
    const bySpacing = measurements.reduce((sum, measured) => sum + measured.report.bySpacing, 0)

    expect(
      bySpacing,
      'no target passed 2.5.8 through the spacing exception, so that branch is untested. The ' +
        'official masthead has undersized controls and they must be reaching it.',
    ).toBeGreaterThan(0)
  })
})
