/**
 * Focus management for the showcase's navigation drawer.
 *
 * An overlay that opens without moving focus, or closes without giving it back,
 * is operable with a mouse and unusable without one. Four facts are the whole
 * contract:
 *
 *   opening moves focus into the overlay
 *   the rest of the page is inert while it is open
 *   Escape closes it
 *   focus returns to the control that opened it
 *
 * `inert` rather than a hand-rolled focus trap, which is what theme.js does. It
 * removes the background from the tab order and from the accessibility tree in
 * one step, so a screen reader user cannot read past the overlay either. A trap
 * built from keydown handlers only fixes the first of those.
 *
 * The showcase runs the same runtime as every consumer path, so this is the same
 * contract the example applications are held to, measured on the page that
 * demonstrates it.
 */
import { test, expect } from '@playwright/test'
import { SITE_PAGES, THEMES, VIEWPORTS } from '../src/showcase.mjs'
import { open } from '../src/open.mjs'
import { inertReport } from '../src/probes.mjs'
import { openDrawer } from './support.mjs'

const NARROW = VIEWPORTS[0] // the drawer only exists below 48rem

for (const showcasePage of SITE_PAGES) {
  test.describe(showcasePage.name, () => {
    for (const theme of THEMES) {
      test(`drawer: opens, holds focus with inert, Escape restores it (${theme.name})`, async ({
        page,
      }) => {
        await open(page, { url: showcasePage.url, theme, viewport: NARROW })

        const trigger = page.locator('[data-wsu-drawer-toggle]').first()
        await expect(trigger).toHaveAttribute('aria-expanded', 'false')

        const { drawer } = await openDrawer(page)
        await expect(trigger).toHaveAttribute('aria-expanded', 'true')

        const selectors = {
          drawer: `#${await trigger.getAttribute('aria-controls')}`,
          backdrop: '[data-wsu-drawer-backdrop]',
        }

        // Focus moved in, rather than merely "the drawer is visible".
        const inside = await page.evaluate(
          (selector) => !!document.activeElement?.closest(selector),
          selectors.drawer,
        )
        expect(inside, 'the drawer opened but focus stayed behind it').toBe(true)

        const regions = await page.evaluate(inertReport, selectors)
        expect(regions.found, 'the drawer was not found by the inert probe').toBe(true)
        expect(
          regions.leaked,
          `the page behind the drawer is still reachable on ${showcasePage.path}. These are not ` +
            `inert: ${regions.leaked.join(', ')}`,
        ).toEqual([])
        expect(regions.drawerInert, 'the drawer itself is inert, which makes it unreachable').toBe(
          false,
        )

        // Tab enough times to get all the way round the drawer and out the other
        // side if anything were reachable behind it.
        for (let i = 0; i < 30; i++) {
          await page.keyboard.press('Tab')
          const escaped = await page.evaluate((selector) => {
            const element = document.activeElement
            if (!element || element === document.body) return false
            return !element.closest(selector)
          }, selectors.drawer)
          expect(
            escaped,
            `Tab number ${i + 1} escaped the open drawer into the page behind it`,
          ).toBe(false)
        }

        await page.keyboard.press('Escape')

        await expect(drawer).toBeHidden()
        await expect(trigger).toHaveAttribute('aria-expanded', 'false')
        await expect(trigger).toBeFocused()

        const afterClose = await page.evaluate(inertReport, selectors)
        expect(
          afterClose.shouldBeInert.filter((region) => region.inert).map((region) => region.element),
          'the page is still inert after the drawer closed',
        ).toEqual([])
      })

      test(`drawer: the backdrop closes it and restores focus (${theme.name})`, async ({ page }) => {
        await open(page, { url: showcasePage.url, theme, viewport: NARROW })

        const { trigger, drawer } = await openDrawer(page)

        // Click the far edge of the viewport. The drawer is docked to the
        // leading edge and covers most of the screen, so clicking near the
        // origin lands on the drawer rather than on the backdrop behind it.
        const size = page.viewportSize()
        await page.mouse.click(size.width - 6, size.height - 6)

        await expect(drawer).toBeHidden()
        await expect(trigger).toBeFocused()
      })
    }
  })
}
