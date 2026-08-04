/**
 * A control that looks operable has something behind it.
 *
 * A sortable column header shipped as a button with an arrow on it, in a table
 * that never sorted, on three of the four consumer paths, while the
 * documentation described sorting as a feature. Pressing it did nothing. There
 * is no attribute, no selector and no accessibility API that tells those two
 * buttons apart, which is why nothing found it.
 *
 * Two questions are asked here, and the second is the one that matters.
 *
 * A button that declares a WayneUI hook has something bound to it. The hook is
 * the markup saying "the runtime wires this"; if the runtime did not, the
 * control is decoration and the page is lying about it. There is no judgement
 * in that and no way for it to be a matter of taste.
 *
 * And the same control behaves the same way on every path that renders it. This
 * is the one that catches the sort button, and it is the only formulation that
 * can. "This button has no listener" is not a defect on its own: these example
 * applications are full of buttons that demonstrate a style and deliberately do
 * nothing, and a check that flagged those would be switched off within a week.
 * "This button has a listener in Vue and none in Blade" is not a matter of
 * taste either. The markup contract already says every path emits the same
 * classes and the same ARIA. This says the same classes do the same thing,
 * which is the half of that claim nobody was checking.
 */
import { test, expect } from '@playwright/test'
import { PAGES, THEMES, VIEWPORTS } from '../src/apps.mjs'
import { open, recordListeners } from '../src/open.mjs'
import { controlReport } from '../src/probes.mjs'

/**
 * The same page rendered by every path that has one.
 *
 * Named after what the page is rather than after any one path's route, because
 * the whole point is that these are the same page.
 */
const FAMILIES = [
  {
    name: 'the internal application page',
    pages: [
      'static-html/internal',
      'raw-php/internal',
      'vue-spa/registration',
      'laravel-blade/registration',
      'laravel-inertia/registration',
    ],
  },
  {
    name: 'the public application page',
    pages: [
      'static-html/public',
      'raw-php/public',
      'vue-spa/catalog',
      'laravel-blade/catalog',
      'laravel-inertia/catalog',
    ],
  },
]

for (const p of PAGES) {
  test.describe(p.name, () => {
    test('every control that declares a hook has something bound to it', async ({ page }) => {
      await recordListeners(page)
      await open(page, { url: p.url, theme: THEMES[0], viewport: VIEWPORTS[2] })

      const report = await page.evaluate(controlReport)
      expect(report.total, 'no controls were found, so this checked nothing').toBeGreaterThan(3)

      /**
       * On screen only. A control inside the closed drawer is wired when the
       * drawer opens, which is where the listener belongs: binding it at load
       * and leaving it bound is how a closed overlay stays live. The overlay
       * spec presses those, and this one asks about the controls a user can
       * press right now.
       */
      const dead = report.controls.filter(
        (c) => c.visible && c.hooks.length && !c.wired && !c.submits,
      )

      expect(
        dead,
        `${dead.length} control(s) on ${p.name} carry a WayneUI hook and have nothing bound to ` +
          `them, so pressing them does nothing:\n` +
          dead.map((c) => `    ${c.element} "${c.name}" declares ${c.hooks.join(' ')}`).join('\n'),
      ).toEqual([])
    })
  })
}

for (const family of FAMILIES) {
  // A path that has dropped out of the matrix cannot be compared, and a family
  // that has quietly shrunk to two would still pass while checking almost
  // nothing, so the count is asserted rather than assumed.
  const targets = family.pages.map((name) => PAGES.find((p) => p.name === name)).filter(Boolean)

  test(`${family.name} is operable the same way on every path that renders it`, async ({ page }) => {
    expect(
      targets.length,
      `${family.name} is registered on ${targets.length} path(s) of the ${family.pages.length} ` +
        `this comparison expects, so it would be comparing next to nothing`,
    ).toBe(family.pages.length)

    await recordListeners(page)

    const byPath = new Map()
    for (const target of targets) {
      await open(page, { url: target.url, theme: THEMES[0], viewport: VIEWPORTS[2] })
      const report = await page.evaluate(controlReport)

      /**
       * Delegation would make "is a listener bound to this element" the wrong
       * question, because a page that listens once on the document answers no
       * for every control while working perfectly. None of these paths does
       * that, and if one starts to, this needs rethinking rather than
       * loosening, so it says so instead of quietly comparing the wrong thing.
       */
      expect(
        report.delegated,
        `${target.name} binds a click listener on the document, so a directly bound listener is ` +
          `no longer evidence of anything and this comparison cannot be trusted`,
      ).toBe(false)

      byPath.set(target.name, report.controls)
    }

    /**
     * Controls are matched by their WayneUI component class and their position
     * among the others of that class, never by their name.
     *
     * The name is exactly what wiring a control changes. theme.js appends
     * "Sort by Course" to a sortable header when it binds it, which is correct
     * and is the whole reason the control is usable by a screen reader, and it
     * also means the wired copy and the dead copy of the same button are called
     * different things. Matching on the name compares neither with the other,
     * finds no disagreement anywhere, and passes.
     *
     * A class whose count differs between paths is left out entirely rather
     * than lined up approximately. `.wsu-btn` is thirteen buttons on one path
     * and twelve on another, and pairing those by position would compare the
     * wrong pairs and invent a disagreement. What each path renders is the
     * markup contract's question; this one only asks about controls both paths
     * agree they have.
     */
    const paths = [...byPath.keys()]
    const classes = new Set([...byPath.values()].flat().map((c) => c.component))

    const compared = []
    const disagreements = []

    for (const component of classes) {
      const perPath = paths.map((path) => ({
        path,
        controls: byPath.get(path).filter((c) => c.component === component),
      }))
      const present = perPath.filter((entry) => entry.controls.length)
      if (present.length < 2) continue
      const counts = new Set(present.map((entry) => entry.controls.length))
      if (counts.size > 1) continue

      for (let index = 0; index < present[0].controls.length; index++) {
        const seen = present.map((entry) => ({ path: entry.path, control: entry.controls[index] }))
        compared.push(`${component}[${index}]`)

        const wired = seen.filter((s) => s.control.wired)
        if (!wired.length || wired.length === seen.length) continue

        disagreements.push(
          `    .${component.split(' ').join('.')} "${seen[0].control.name}"\n` +
            `      operable on: ${wired.map((s) => s.path).join(', ')}\n` +
            `      dead on:     ${seen
              .filter((s) => !s.control.wired)
              .map((s) => s.path)
              .join(', ')}`,
        )
      }
    }

    expect(
      compared.length,
      'no control was rendered by more than one path in the same number, so nothing was compared',
    ).toBeGreaterThan(2)

    expect(
      disagreements,
      `${disagreements.length} control(s) on ${family.name} are operable on some paths and ` +
        `decoration on others. The same markup renders on all of them, so on the paths below it ` +
        `looks exactly as operable as it does on the ones where it works:\n` +
        disagreements.join('\n'),
    ).toEqual([])
  })
}
