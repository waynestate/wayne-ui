/**
 * The landmark skeleton: one banner, one contentinfo, one main, on every page.
 *
 * A template shipped with a banner and no contentinfo and nothing noticed. axe
 * has rules that would have said so, but they live under `best-practice`, and
 * the axe spec excludes that pass over the vendored `.wsuheader` and
 * `.wsufooter` subtrees, which are npm dependencies this project does not fork.
 * That exclusion is correct for what it was written for and it took the
 * landmark rules with it, so the requirement went unchecked everywhere.
 *
 * Asserting it here rather than reinstating a rule inside an exclusion keeps
 * both facts intact: the vendored chrome stays out of the advisory pass, and
 * the structure every page in this system shares is gated in its own right.
 *
 * "Exactly one on every page" is also what makes every page the same as every
 * other, without any page needing to know what the others contain. A count is
 * the whole assertion. Nothing here reads a class name, an id or a word of
 * copy, so a page that renames its footer, wraps it, or renders it from a
 * different consumer path is measured the same way.
 *
 * Three viewports, because a landmark can be laid out away at a breakpoint. A
 * footer that is `display: none` below 768px is not a footer any narrow-screen
 * user has, and the probe counts it as absent for exactly that reason.
 */
import { test, expect } from '@playwright/test'
import { PAGES, THEMES, VIEWPORTS } from '../src/apps.mjs'
import { open } from '../src/open.mjs'
import { landmarkReport } from '../src/probes.mjs'

/** One of each, on every page, at every width. */
const REQUIRED = {
  banner: 'the bar at the top of the page',
  contentinfo: 'the footer',
  main: 'the content this page exists for',
}

for (const p of PAGES) {
  test.describe(p.name, () => {
    for (const viewport of VIEWPORTS) {
      test(`landmarks: one banner, one contentinfo, one main at ${viewport.name}px`, async ({
        page,
      }) => {
        await open(page, { url: p.url, theme: THEMES[0], viewport })

        const report = await page.evaluate(landmarkReport)

        for (const [role, what] of Object.entries(REQUIRED)) {
          const found = report.found[role]
          expect(
            found.length,
            `${p.name} at ${viewport.width}px has ${found.length} ${role} landmark(s) and needs ` +
              `exactly one (${what}). Found: ${found.join(', ') || 'nothing'}.\n` +
              `    banner: ${report.found.banner.join(', ') || 'none'}\n` +
              `    contentinfo: ${report.found.contentinfo.join(', ') || 'none'}\n` +
              `    main: ${report.found.main.join(', ') || 'none'}`,
          ).toBe(1)
        }

        // A page with no navigation landmark at all is a page whose links are
        // not grouped into anything, which is the same class of omission.
        expect(
          report.counts.navigation,
          `${p.name} at ${viewport.width}px has no navigation landmark`,
        ).toBeGreaterThan(0)
      })
    }
  })
}
