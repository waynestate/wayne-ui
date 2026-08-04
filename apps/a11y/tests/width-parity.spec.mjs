/**
 * What the page can do at 1440 it can still do at 320.
 *
 * WCAG 1.4.10 asks that content reflow at 320 CSS pixels without loss of
 * information or functionality, and the second half of that sentence is the one
 * nothing here was checking. The suite has always opened every page at 320, 768
 * and 1440, so it saw the narrow layout on every single run. It had no
 * assertion that compared one width against another, so a search field that
 * lived only in the desktop bar, and a primary navigation that no width below
 * the drawer breakpoint could reach, both went through green.
 *
 * Affordances are compared by name rather than by element, mechanism or
 * position, because none of those are what a person loses. A bar link that
 * becomes a drawer link is the same offer. A search field that becomes an icon
 * you press to get a field is the same offer. A search field that becomes
 * nothing is not.
 *
 * At 320 the page is given every chance to still have the thing: in place,
 * behind a disclosure, or inside the drawer. Every closed disclosure on the page
 * is opened in turn and what it reveals is counted as reachable, because it is.
 * Only what cannot be reached by any of those is a failure.
 */
import { test, expect } from '@playwright/test'
import { PAGES, THEMES, VIEWPORTS } from '../src/apps.mjs'
import { open } from '../src/open.mjs'
import { affordanceReport } from '../src/probes.mjs'

const NARROW = VIEWPORTS[0]
const WIDE = VIEWPORTS[2]

/**
 * The official masthead and footer are left out, and only these.
 *
 * They are @waynestate/wsuheader and @waynestate/wsufooter, consumed as
 * dependencies and never forked, and they carry their own responsive design:
 * below 755px the Warrior Strong lockup is laid out away entirely and the
 * wayne.edu search field becomes a link to the search page. Neither is WayneUI's
 * to change, and a gate that can only be satisfied by changing somebody else's
 * component is a gate that gets switched off.
 *
 * This is the same boundary the axe spec draws for the same reason, and it is
 * not an exemption from the suite: those controls are measured for target size,
 * reflow, contrast, focus and keyboard order like everything else. What is not
 * asserted about them, and only about them, is that they offer the same things
 * at both widths.
 */
const VENDORED = ['.wsuheader', '.wsufooter']

for (const p of PAGES) {
  test.describe(p.name, () => {
    for (const theme of THEMES) {
      test(`everything available at 1440 is reachable at 320 (${theme.name})`, async ({ page }) => {
        await open(page, { url: p.url, theme, viewport: WIDE })
        const wide = await page.evaluate(affordanceReport, { excludeWithin: VENDORED })
        expect(
          wide.names.length,
          'nothing interactive was found at 1440, so this compared nothing',
        ).toBeGreaterThan(5)

        await open(page, { url: p.url, theme, viewport: NARROW })
        const reachable = new Set((await page.evaluate(affordanceReport, { excludeWithin: VENDORED })).names)

        /**
         * Everything that opens, opened.
         *
         * A disclosure is the legitimate answer to a narrow screen, so the
         * check has to press them all before it can claim something is gone.
         * The drawer makes the rest of the page inert while it is open and the
         * probe honours that, which is why each one is opened, read and closed
         * again rather than all at once.
         */
        for (const trigger of await page.$$('button[aria-expanded], [role="button"][aria-expanded]')) {
          if (!(await trigger.isVisible())) continue
          if ((await trigger.getAttribute('aria-expanded')) !== 'false') continue

          await trigger.click()
          const revealed = await page.evaluate(affordanceReport, { excludeWithin: VENDORED })
          for (const name of revealed.names) reachable.add(name)
          await page.keyboard.press('Escape')
        }

        const lost = wide.names.filter((name) => !reachable.has(name))

        expect(
          lost,
          `${lost.length} thing(s) a user can do at 1440 cannot be reached at 320 on ${p.name} ` +
            `(${theme.name}), in place, behind a disclosure or inside the drawer. This is the ` +
            `loss of functionality half of 1.4.10:\n` +
            lost.map((name) => `    ${wide.examples[name]}`).join('\n'),
        ).toEqual([])
      })
    }
  })
}
