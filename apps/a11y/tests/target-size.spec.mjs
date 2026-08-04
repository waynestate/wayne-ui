/**
 * WCAG 2.5.8 Target Size (Minimum), with the spacing exception implemented.
 *
 * 24x24 CSS pixels, or an undersized target whose 24px circle intersects no
 * other target and no other undersized target's circle.
 *
 * The exception is not a convenience here. The official Wayne State masthead
 * carries a login link, a search icon and a Warrior Strong lockup that are all
 * smaller than 24px, and it is not ours to restyle: forcing 44px onto the
 * official search submit distorts the background-image glyph it draws itself
 * with. A harness that only knew the 24x24 rule would leave two options, fail
 * forever or exclude the masthead, and excluding it would stop the university's
 * own chrome being tested at all.
 *
 * The report distinguishes targets that pass on size from targets that pass on
 * spacing, and the spacing count is asserted to be non-zero on the public
 * template. If that path ever stops being exercised, this file has quietly
 * become a 24x24 check with the hard part removed.
 */
import { test, expect } from '@playwright/test'
import { PAGES, THEMES, VIEWPORTS } from '../src/apps.mjs'
import { open } from '../src/open.mjs'
import { targetSizeReport } from '../src/probes.mjs'

const explain = (failures) =>
  failures
    .map(
      (f) =>
        `\n    ${f.name}\n      ${f.width}x${f.height}px, under 24x24, and the spacing exception ` +
        `does not apply:` +
        f.conflicts.map((c) => `\n        ${c.reason}: ${c.with}`).join(''),
    )
    .join('')

for (const p of PAGES) {
  test.describe(p.name, () => {
    for (const theme of THEMES) {
      for (const viewport of VIEWPORTS) {
        test(`target size: every target is 24px or spaced (${theme.name} at ${viewport.name}px)`, async ({
          page,
        }) => {
          await open(page, { url: p.url, theme, viewport })

          const report = await page.evaluate(targetSizeReport)

          expect(report.total, 'no interactive targets were found, so the probe is broken').toBeGreaterThan(5)
          expect(
            report.failures,
            `${report.failures.length} of ${report.total} target(s) fail 2.5.8 on ${p.name} ` +
              `(${theme.name}, ${viewport.width}px):${explain(report.failures)}`,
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
        await open(page, { url: p.url, theme, viewport: VIEWPORTS[0] })

        const trigger = page.locator('[data-wsu-drawer-toggle]').first()
        expect(await trigger.isVisible(), 'the drawer trigger is not visible at 320px').toBe(true)
        await trigger.click()
        await expect(page.locator('.wsu-sidebar')).toBeVisible()

        const report = await page.evaluate(targetSizeReport)
        expect(
          report.failures,
          `${report.failures.length} target(s) in the open drawer fail 2.5.8:${explain(report.failures)}`,
        ).toEqual([])
      })
    }
  })
}

/**
 * The spacing exception is load-bearing, and this keeps it exercised.
 *
 * The public template embeds the official masthead, whose controls are the ones
 * that depend on the exception. If the count ever reaches zero, either the
 * masthead has gone or the probe has stopped seeing it, and both would make
 * every other assertion in this file pass for the wrong reason.
 */
test.describe('the spacing exception', () => {
  const publicPage = PAGES.find((p) => p.name === 'static-html/public')

  test('is genuinely exercised by the official masthead', async ({ page }) => {
    expect(publicPage, 'the public template is missing from the matrix').toBeTruthy()
    await open(page, { url: publicPage.url, theme: THEMES[0], viewport: VIEWPORTS[2] })

    await expect(page.locator('.wsuheader')).toBeVisible()

    const report = await page.evaluate(targetSizeReport)
    expect(
      report.bySpacing,
      'no target passed 2.5.8 through the spacing exception, so that branch is untested. ' +
        'The official masthead has undersized controls and they must be reaching it.',
    ).toBeGreaterThan(0)
    expect(report.failures, explain(report.failures)).toEqual([])
  })
})
