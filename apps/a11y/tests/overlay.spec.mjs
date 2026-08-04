/**
 * Focus management for the drawer and the application search.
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
 * The inert assertion walks the drawer's ancestor chain rather than checking the
 * direct children of body, because the drawer is nested inside the shell. Tab is
 * then pressed enough times to get all the way round, because "the attribute is
 * set" and "focus cannot get out" are different claims and only the second one
 * is the requirement.
 *
 * The expanding search has its own history. It transitions visibility, and a
 * discrete property with allow-discrete does not commit its flip synchronously,
 * so focus() ran against a still-hidden element and was silently ignored. That
 * is why "focus is in the field" is asserted rather than "the field is
 * expanded". The two disagreed for an afternoon.
 */
import { test, expect } from '@playwright/test'
import { PAGES, THEMES, VIEWPORTS } from '../src/apps.mjs'
import { open } from '../src/open.mjs'
import { inertReport } from '../src/probes.mjs'

const NARROW = VIEWPORTS[0] // the drawer only exists below 48rem
const SELECTORS = { drawer: '.wsu-sidebar', backdrop: '[data-wsu-drawer-backdrop]' }

for (const p of PAGES) {
  test.describe(p.name, () => {
    for (const theme of THEMES) {
      test(`drawer: opens, holds focus with inert, Escape restores it (${theme.name})`, async ({
        page,
      }) => {
        await open(page, { url: p.url, theme, viewport: NARROW })

        const trigger = page.locator('[data-wsu-drawer-toggle]').first()
        expect(await trigger.isVisible(), 'the drawer trigger is not visible at 320px').toBe(true)

        const drawer = page.locator('.wsu-sidebar')
        await expect(trigger).toHaveAttribute('aria-expanded', 'false')
        await expect(drawer).toBeHidden()

        await trigger.click()

        await expect(drawer).toBeVisible()
        await expect(trigger).toHaveAttribute('aria-expanded', 'true')

        // Focus moved in, rather than merely "the drawer is visible".
        const inside = await page.evaluate(() => !!document.activeElement?.closest('.wsu-sidebar'))
        expect(inside, 'the drawer opened but focus stayed behind it').toBe(true)

        const regions = await page.evaluate(inertReport, SELECTORS)
        expect(regions.found, 'the drawer was not found by the inert probe').toBe(true)
        expect(
          regions.leaked,
          `the page behind the drawer is still reachable. These are not inert: ` +
            regions.leaked.join(', '),
        ).toEqual([])
        expect(regions.drawerInert, 'the drawer itself is inert, which makes it unreachable').toBe(false)

        // Tab enough times to get all the way round the drawer and out the other
        // side if anything were reachable behind it.
        for (let i = 0; i < 30; i++) {
          await page.keyboard.press('Tab')
          const escaped = await page.evaluate(() => {
            const el = document.activeElement
            if (!el || el === document.body) return false
            return !el.closest('.wsu-sidebar')
          })
          expect(escaped, `Tab number ${i + 1} escaped the open drawer into the page behind it`).toBe(
            false,
          )
        }

        await page.keyboard.press('Escape')

        await expect(drawer).toBeHidden()
        await expect(trigger).toHaveAttribute('aria-expanded', 'false')
        await expect(trigger).toBeFocused()

        const afterClose = await page.evaluate(inertReport, SELECTORS)
        expect(
          afterClose.shouldBeInert.filter((r) => r.inert).map((r) => r.element),
          'the page is still inert after the drawer closed',
        ).toEqual([])
      })

      test(`drawer: the backdrop closes it and restores focus (${theme.name})`, async ({ page }) => {
        await open(page, { url: p.url, theme, viewport: NARROW })

        const trigger = page.locator('[data-wsu-drawer-toggle]').first()
        expect(await trigger.isVisible(), 'the drawer trigger is not visible at 320px').toBe(true)

        await trigger.click()
        await expect(page.locator('.wsu-sidebar')).toBeVisible()

        // Click the far edge of the viewport. The drawer is docked to the
        // leading edge and covers most of the screen, so clicking near the
        // origin lands on the drawer rather than on the backdrop behind it.
        const size = page.viewportSize()
        await page.mouse.click(size.width - 6, size.height - 6)

        await expect(page.locator('.wsu-sidebar')).toBeHidden()
        await expect(trigger).toBeFocused()
      })
    }
  })
}

/**
 * The expanding search on the public templates.
 *
 * The icon and the field are one control, so activating the icon has to land
 * focus in the field, and Escape has to hand it back rather than dropping the
 * user at the top of the document.
 */
test.describe('expanding search', () => {
  const targets = PAGES.filter((p) => ['static-html/public', 'raw-php/public', 'vue-spa/catalog'].includes(p.name))

  for (const target of targets) {
    for (const theme of THEMES) {
      test(`${target.name}: expands, focuses the field, Escape restores focus (${theme.name})`, async ({
        page,
      }) => {
        await open(page, { url: target.url, theme, viewport: VIEWPORTS[2] })

        const wrapper = page.locator('[data-wsu-search-expand]')
        const trigger = wrapper.locator('.wsu-app-bar__search-trigger')
        const field = wrapper.locator('input')

        await expect(trigger).toHaveAttribute('aria-expanded', 'false')

        await trigger.click()
        await expect(wrapper).toHaveAttribute('data-expanded', '')
        await expect(trigger).toHaveAttribute('aria-expanded', 'true')
        await expect(field).toBeFocused()

        await page.keyboard.press('Escape')
        await expect(wrapper).not.toHaveAttribute('data-expanded', '')
        await expect(trigger).toHaveAttribute('aria-expanded', 'false')
        await expect(trigger).toBeFocused()
      })

      test(`${target.name}: keyboard activation focuses the field, not the icon (${theme.name})`, async ({
        page,
      }) => {
        await open(page, { url: target.url, theme, viewport: VIEWPORTS[2] })

        const wrapper = page.locator('[data-wsu-search-expand]')
        await wrapper.locator('.wsu-app-bar__search-trigger').focus()
        await page.keyboard.press('Enter')
        await expect(wrapper.locator('input')).toBeFocused()
      })

      test(`${target.name}: a query in progress is never discarded by a collapse (${theme.name})`, async ({
        page,
      }) => {
        await open(page, { url: target.url, theme, viewport: VIEWPORTS[2] })

        const wrapper = page.locator('[data-wsu-search-expand]')
        await wrapper.locator('.wsu-app-bar__search-trigger').click()
        await page.keyboard.type('data structures')

        // Focus leaves the control entirely, and the field must stay open.
        await page.locator('.wsu-app-bar__brand').focus()
        await expect(wrapper).toHaveAttribute('data-expanded', '')
        await expect(wrapper.locator('input')).toHaveValue('data structures')
      })
    }
  }
})

/**
 * The collapsed search row on the internal templates: the same contract by a
 * different mechanism, because the internal bar reveals a row rather than
 * growing a field.
 */
test.describe('collapsed search row', () => {
  const targets = PAGES.filter((p) =>
    ['static-html/internal', 'raw-php/internal', 'vue-spa/registration'].includes(p.name),
  )

  for (const target of targets) {
    for (const theme of THEMES) {
      test(`${target.name}: reveals, focuses the field, Escape restores focus (${theme.name})`, async ({
        page,
      }) => {
        await open(page, { url: target.url, theme, viewport: NARROW })

        const trigger = page.locator('[data-wsu-search-toggle]')
        const row = page.locator('.wsu-app-bar__search-row')

        await expect(trigger).toBeVisible()
        await expect(row).toBeHidden()
        await expect(trigger).toHaveAttribute('aria-expanded', 'false')

        await trigger.click()
        await expect(row).toBeVisible()
        await expect(trigger).toHaveAttribute('aria-expanded', 'true')
        await expect(row.locator('input')).toBeFocused()

        await page.keyboard.press('Escape')
        await expect(row).toBeHidden()
        await expect(trigger).toHaveAttribute('aria-expanded', 'false')
        await expect(trigger).toBeFocused()
      })

      test(`${target.name}: the hidden search row is out of the tab order (${theme.name})`, async ({
        page,
      }) => {
        await open(page, { url: target.url, theme, viewport: NARROW })

        // Anything hidden must be genuinely out of the tab order. Landing on an
        // invisible control is a 2.4.3 failure.
        const reachable = await page.evaluate(() => {
          const row = document.querySelector('.wsu-app-bar__search-row')
          const field = row?.querySelector('input')
          if (!field) return { missing: true }
          field.focus()
          return { hidden: row.hidden, focused: document.activeElement === field }
        })
        expect(reachable.missing, 'no collapsed search row was found').toBeFalsy()
        expect(reachable.hidden).toBe(true)
        expect(reachable.focused, 'the hidden search field can still take focus').toBe(false)
      })
    }
  }
})
