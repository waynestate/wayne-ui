/**
 * Every in-page reference points at something that exists.
 *
 * An error summary linked each failure to the field it described, the way 3.3.1
 * asks, and one of those links named an id no element in the document had. It
 * focused nothing and scrolled nowhere. It shipped in two consumer paths, and
 * both of those paths had tests: one asserting the summary rendered a link, one
 * asserting the field rendered with an id. Neither crossed the seam between
 * them, and a dead link is entirely made of that seam.
 *
 * So this crosses it, for every attribute in this system that names an id
 * rather than only for the one that failed. The cost is the same and the class
 * of defect is the same: a reference is either resolvable in the document it
 * was written in or it is decoration.
 *
 * Run twice per page. Once at the widest viewport, and once at 320 with the
 * drawer open, because that is the state in which the runtime writes references
 * of its own (aria-controls onto the trigger, aria-labelledby inside the drawer)
 * and a reference written by script is no more likely to resolve than one
 * written by hand.
 */
import { test, expect } from '@playwright/test'
import { PAGES, THEMES, VIEWPORTS } from '../src/apps.mjs'
import { open, spriteSettled } from '../src/open.mjs'
import { referenceReport } from '../src/probes.mjs'

const format = (dangling) =>
  dangling.map((d) => `    ${d.attribute}="${d.target}" on ${d.element}`).join('\n')

const assertResolved = (report, where) => {
  expect(
    report.checked.anchors + report.checked.uses + report.checked.idrefs,
    `no references were found on ${where} at all, so this checked nothing`,
  ).toBeGreaterThan(5)

  expect(
    report.dangling,
    `${report.danglingCount} reference(s) on ${where} name an id that nothing in the ` +
      `document has. Each one is silently dead: it focuses nothing and moves nothing.\n` +
      format(report.dangling),
  ).toEqual([])
}

for (const p of PAGES) {
  test.describe(p.name, () => {
    test('every in-page reference resolves', async ({ page }) => {
      await open(page, { url: p.url, theme: THEMES[0], viewport: VIEWPORTS[2] })

      // The icons are references too, and they are the one kind that is not
      // resolvable until the sprite has been fetched and injected. Measuring
      // before that reports every icon on the page as dangling, which is a
      // timing bug in the check rather than a defect in the page.
      expect(
        await spriteSettled(page),
        `the icon sprite never arrived on ${p.name}, so every <use href="#wsu-…"> on the page ` +
          `points at nothing and no icon is drawn`,
      ).toBe(true)

      const report = await page.evaluate(referenceReport)
      assertResolved(report, p.name)
    })

    test('every in-page reference resolves with the drawer open', async ({ page }) => {
      await open(page, { url: p.url, theme: THEMES[0], viewport: VIEWPORTS[0] })
      expect(await spriteSettled(page), 'the icon sprite never arrived').toBe(true)

      const trigger = page.locator('[data-wsu-drawer-toggle]').first()
      expect(await trigger.isVisible(), 'the drawer trigger is not visible at 320px').toBe(true)
      await trigger.click()
      await expect(page.locator('.wsu-sidebar')).toBeVisible()

      const report = await page.evaluate(referenceReport)
      assertResolved(report, `${p.name} with the drawer open`)
    })
  })
}
