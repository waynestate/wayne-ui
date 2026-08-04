/**
 * axe-core, on every page, in both themes, at every viewport.
 *
 * Zero violations. Not "no criticals", and not "no new violations against a
 * baseline", because a baseline file is how a design system accumulates
 * permanent exceptions nobody remembers agreeing to.
 *
 * Both themes, because half the visual defects found in this repository were
 * only wrong in one of them. Three viewports, because the app bar, the sidebar
 * and the search are three different components either side of the 768px
 * breakpoint.
 */
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { PAGES, THEMES, VIEWPORTS } from '../src/apps.mjs'
import { open } from '../src/open.mjs'

/** WCAG 2.2 AA is the floor, so every A and AA tag through 2.2 is in scope. */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

/**
 * axe's best-practice rules are not WCAG requirements, but every one of them
 * that fires on a design system is a defect the consuming application inherits.
 * A nested landmark or a skipped heading level is not advisory when it is baked
 * into the chrome that every page renders, so they are gated too.
 *
 * The one exclusion is the official Wayne State masthead and footer. They are
 * npm dependencies rather than WayneUI markup, they are not ours to fork, and
 * they place their login link and site search outside any landmark, which axe
 * reports as `region`. Excluding them from the advisory pass is not the same as
 * excluding them from the gate: the WCAG pass above runs against the whole
 * document, masthead included, and the target-size, reflow and keyboard gates
 * measure their controls directly.
 */
const ADVISORY = ['best-practice']
const VENDORED = ['.wsuheader', '.wsufooter']

const format = (violations) =>
  violations
    .map(
      (v) =>
        `\n  [${v.impact ?? 'n/a'}] ${v.id}: ${v.help}\n    ${v.helpUrl}\n` +
        v.nodes
          .slice(0, 5)
          .map(
            (n) => `    at ${n.target.join(' ')}\n      ${n.failureSummary?.replace(/\n/g, '\n      ')}`,
          )
          .join('\n'),
    )
    .join('\n')

for (const p of PAGES) {
  test.describe(p.name, () => {
    for (const theme of THEMES) {
      for (const viewport of VIEWPORTS) {
        test(`axe WCAG 2.2 AA: ${theme.name} at ${viewport.name}px`, async ({ page }) => {
          await open(page, { url: p.url, theme, viewport })

          const results = await new AxeBuilder({ page }).withTags(WCAG).analyze()

          expect(
            results.violations,
            `${results.violations.length} WCAG violation(s) on ${p.name} ` +
              `(${theme.name}, ${viewport.width}px):${format(results.violations)}`,
          ).toEqual([])

          // A run that inspected nothing is not a passing run.
          expect(results.passes.length, 'axe checked no rules at all').toBeGreaterThan(10)
        })
      }
    }

    test('axe best practice, excluding the vendored official chrome', async ({ page }) => {
      await open(page, { url: p.url, theme: THEMES[0], viewport: VIEWPORTS[2] })

      let builder = new AxeBuilder({ page }).withTags(ADVISORY)
      for (const selector of VENDORED) builder = builder.exclude(selector)
      const results = await builder.analyze()

      expect(
        results.violations,
        `${results.violations.length} best-practice violation(s) in WayneUI's own markup on ` +
          `${p.name}:${format(results.violations)}`,
      ).toEqual([])
    })

    /**
     * The drawer is a different page state, and the one most likely to be wrong.
     * An overlay that leaves the page behind it in the accessibility tree reads
     * as a page with two navigations and no dialog.
     */
    for (const theme of THEMES) {
      test(`axe with the drawer open: ${theme.name} at 320px`, async ({ page }) => {
        await open(page, { url: p.url, theme, viewport: VIEWPORTS[0] })

        const trigger = page.locator('[data-wsu-drawer-toggle]').first()
        expect(await trigger.isVisible(), 'the drawer trigger is not visible at 320px').toBe(true)

        await trigger.click()
        await expect(page.locator('.wsu-sidebar')).toBeVisible()

        const results = await new AxeBuilder({ page }).withTags(WCAG).analyze()
        expect(
          results.violations,
          `${results.violations.length} WCAG violation(s) with the drawer open on ${p.name} ` +
            `(${theme.name}):${format(results.violations)}`,
        ).toEqual([])
      })
    }
  })
}
