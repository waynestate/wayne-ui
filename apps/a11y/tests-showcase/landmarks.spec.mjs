/**
 * The landmark skeleton: one banner, one contentinfo, one main, on every page.
 *
 * Counted in the page's own document rather than across the preview frames. A
 * frame is a document of its own with its own skeleton, and merging them would
 * report the component gallery as a page with eight banners, which is a fact
 * about how the gallery is built rather than about whether this page has a
 * header. The axe pass draws the boundary in the same place: it measures this
 * document without the frames, then each frame as the document it is, so two
 * landmarks answering to one name inside a single preview fail that preview.
 *
 * Three viewports, because a landmark can be laid out away at a breakpoint. A
 * footer that is `display: none` below 768px is not a footer any narrow-screen
 * user has, and the probe counts it as absent for exactly that reason.
 */
import { test, expect } from '@playwright/test'
import { SITE_PAGES, THEMES, VIEWPORTS } from '../src/showcase.mjs'
import { open } from '../src/open.mjs'
import { landmarkReport } from '../src/probes.mjs'
import { openDrawer } from './support.mjs'

/** One of each, on every page, at every width. */
const REQUIRED = {
  banner: 'the bar at the top of the page',
  contentinfo: 'the footer',
  main: 'the content this page exists for',
}

for (const showcasePage of SITE_PAGES) {
  test.describe(showcasePage.name, () => {
    for (const viewport of VIEWPORTS) {
      test(`landmarks: one banner, one contentinfo, one main at ${viewport.name}px`, async ({
        page,
      }) => {
        await open(page, { url: showcasePage.url, theme: THEMES[0], viewport })

        const report = await page.evaluate(landmarkReport)

        for (const [role, what] of Object.entries(REQUIRED)) {
          const found = report.found[role]
          expect(
            found.length,
            `${showcasePage.path} at ${viewport.width}px has ${found.length} ${role} landmark(s) ` +
              `and needs exactly one (${what}). Found: ${found.join(', ') || 'nothing'}.\n` +
              `    banner: ${report.found.banner.join(', ') || 'none'}\n` +
              `    contentinfo: ${report.found.contentinfo.join(', ') || 'none'}\n` +
              `    main: ${report.found.main.join(', ') || 'none'}`,
          ).toBe(1)
        }

        /**
         * A page with no navigation landmark at all is a page whose links are
         * not grouped into anything, which is the same class of omission.
         *
         * Below the drawer breakpoint the navigation is the drawer, and on the
         * home page that is the only one: the primary nav and the sidebar are
         * both `display: none` at 320px and it carries no breadcrumb, so the
         * resting page has none. Opening the drawer is how a visitor reaches it,
         * so that is where it is counted, and the assertion is stronger for it.
         * It now says the drawer contains a navigation landmark rather than only
         * that the page has one somewhere.
         */
        if (viewport.width < 768) {
          await openDrawer(page)
          const opened = await page.evaluate(landmarkReport)
          expect(
            opened.counts.navigation,
            `${showcasePage.path} at ${viewport.width}px has no navigation landmark, with the ` +
              `drawer open`,
          ).toBeGreaterThan(0)
        } else {
          expect(
            report.counts.navigation,
            `${showcasePage.path} at ${viewport.width}px has no navigation landmark`,
          ).toBeGreaterThan(0)
        }
      })
    }
  })
}
