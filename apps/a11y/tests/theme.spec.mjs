/**
 * Theme resolution, ADR-0005.
 *
 * Three steps, in order:
 *
 *   1. an explicit choice, stored under `wsu-theme`, which always wins
 *   2. prefers-color-scheme: dark
 *   3. light
 *
 * An unrecognised stored value is discarded and falls through to step 2, the
 * operating system, rather than straight to light.
 *
 * This behaviour has already been reversed once and regressed once, silently,
 * because nothing measured it. Five places have to agree for a page to resolve
 * one theme rather than two: the media block in the token CSS, `color-scheme` on
 * :root, resolveTheme() in theme.js, the inline pre-paint snippet that is copied
 * into every consumer path, and the daisyUI adapter. The snippet is the copy
 * that drifts, so every page in the matrix is checked rather than one of them.
 *
 * Every test here emulates the colour scheme explicitly. A test about a stored
 * value that leaves the preference to the host passes or fails depending on
 * whose machine it runs on, which is worse than having no test at all: it still
 * reports green most of the time.
 *
 * Both halves of each rule are checked, because the settled attribute is not the
 * whole requirement:
 *
 *   what the page decided   [data-theme], the classes and color-scheme
 *   what the page painted   the surface and text colours on <body>
 *   when it decided it      the first value [data-theme] ever held
 *
 * The third is what makes this a test of the pre-paint snippet. theme.js runs a
 * few hundred milliseconds later and corrects anything the snippet got wrong, so
 * a suite that only looked at the settled state would pass while every reader
 * with the OS set to dark watched the page open white and then turn.
 */
import { test, expect } from '@playwright/test'
import { PAGES, NO_SCRIPT_PAGES } from '../src/apps.mjs'
import { seedTheme, recordThemeChanges } from '../src/open.mjs'
import { themeReport } from '../src/probes.mjs'

const LIGHT = 'wsu'
const DARK = 'wsu-dark'

/**
 * Arrive at a page as someone with these settings would.
 *
 * Order matters. The colour scheme and the stored value are both in place before
 * the navigation, because the snippet reads them in <head>; anything applied
 * afterwards is testing a state nobody arrives in.
 */
async function arrive(page, { url, stored, colorScheme }) {
  await page.emulateMedia({ colorScheme })
  await recordThemeChanges(page)
  await seedTheme(page, stored)
  await page.goto(url, { waitUntil: 'load' })
  return page.evaluate(themeReport)
}

/** The page painted a dark theme, judged on the pixels rather than a hex value. */
function expectDarkSurfaces(report, why) {
  expect(report.surfaceLuminance, `${why}, but the surface colour could not be read`).not.toBeNull()
  expect(
    report.surfaceLuminance,
    `${why}. The surface is ${report.surface} (luminance ` +
      `${report.surfaceLuminance?.toFixed(3)}) with ${report.text} text on it, which is a light ` +
      `page. --wsu-surface resolved to ${report.surfaceToken}.`,
  ).toBeLessThan(report.textLuminance)
}

/** And the same for light. */
function expectLightSurfaces(report, why) {
  expect(report.surfaceLuminance, `${why}, but the surface colour could not be read`).not.toBeNull()
  expect(
    report.surfaceLuminance,
    `${why}. The surface is ${report.surface} (luminance ` +
      `${report.surfaceLuminance?.toFixed(3)}) with ${report.text} text on it, which is a dark ` +
      `page. --wsu-surface resolved to ${report.surfaceToken}.`,
  ).toBeGreaterThan(report.textLuminance)
}

/**
 * The resolution table.
 *
 * Each rule is checked from both directions. One direction alone cannot tell a
 * working implementation from one that ignores half its inputs: garbage plus a
 * dark OS passes both for code that falls through to the OS and for code that
 * treats anything unrecognised as dark, and only garbage plus a light OS
 * separates them.
 */
const CASES = [
  {
    name: 'with nothing stored and the OS set to dark, the page opens dark',
    stored: null,
    colorScheme: 'dark',
    expected: DARK,
  },
  {
    name: 'with nothing stored and the OS set to light, the page opens light',
    stored: null,
    colorScheme: 'light',
    expected: LIGHT,
  },
  {
    name: 'a stored choice of light beats an OS set to dark',
    stored: LIGHT,
    colorScheme: 'dark',
    expected: LIGHT,
  },
  {
    name: 'a stored choice of dark beats an OS set to light',
    stored: DARK,
    colorScheme: 'light',
    expected: DARK,
  },
  {
    /*
     * The case most likely to regress.
     *
     * `stored === 'wsu-dark' || (stored !== 'wsu' && matchMedia(...).matches)`
     * is easy to write as `stored === 'wsu-dark' || stored === null && ...`, or
     * to shorten into something that treats anything unrecognised as light. Both
     * strand the reader in the theme they did not choose, and neither is visible
     * in the source until someone has a corrupted value.
     */
    name: 'an unrecognised stored value falls through to the OS, which is dark',
    stored: '{"theme":"wsu-dark"}',
    colorScheme: 'dark',
    expected: DARK,
  },
  {
    name: 'an unrecognised stored value falls through to the OS, which is light',
    stored: 'DARK MODE PLEASE',
    colorScheme: 'light',
    expected: LIGHT,
  },
]

for (const p of PAGES) {
  test.describe(p.name, () => {
    for (const c of CASES) {
      test(`theme: ${c.name}`, async ({ page }) => {
        const stored = c.stored === null ? 'nothing stored' : `${JSON.stringify(c.stored)} stored`
        const setting = `${stored}, OS ${c.colorScheme}`
        const report = await arrive(page, { url: p.url, stored: c.stored, colorScheme: c.colorScheme })

        expect(
          report.attribute,
          `${p.name} with ${setting} should resolve ${c.expected}, and data-theme says ` +
            `${report.attribute}`,
        ).toBe(c.expected)

        // Both switching mechanisms, because a page may read either. daisyUI
        // reads the attribute above and Tailwind and shadcn-vue read the class,
        // and the two disagreeing is how a component ends up dark on dark.
        expect(
          report.classes,
          `with ${setting} the attribute says ${report.attribute} but the class list is ` +
            `${report.classes.join(' ') || '(empty)'}`,
        ).toContain(c.expected === DARK ? 'dark' : 'light')

        // Form controls and scrollbars are painted by the browser, not by the
        // stylesheet, and this is the only thing that tells it which to paint.
        expect(
          report.colorScheme,
          `with ${setting} the page resolved ${c.expected} but color-scheme is ` +
            `${report.colorScheme}, so the native controls will not follow`,
        ).toBe(c.expected === DARK ? 'dark' : 'light')

        if (c.expected === DARK) expectDarkSurfaces(report, `${p.name} with ${setting} should be dark`)
        else expectLightSurfaces(report, `${p.name} with ${setting} should be light`)

        // The pre-paint snippet got the same answer, so nothing flashed. An
        // empty history means the snippet never ran at all.
        expect(
          report.history?.length,
          `${p.name} never set data-theme before the page settled, so the inline snippet in ` +
            `<head> is missing or threw`,
        ).toBeGreaterThan(0)
        expect(
          report.history[0],
          `${p.name} with ${setting} settles on ${c.expected} but painted ${report.history[0]} ` +
            `first. That is the flash of the wrong theme the inline snippet exists to prevent, ` +
            `and it means the snippet and resolveTheme() disagree.`,
        ).toBe(c.expected)
        expect(
          [...new Set(report.history)],
          `${p.name} with ${setting} changed theme while loading: ${report.history.join(' then ')}`,
        ).toEqual([c.expected])
      })
    }

    /**
     * The OS changes under a page that is already open.
     *
     * theme.js listens for the media query and re-applies, but only while no
     * explicit choice is stored. Someone who has chosen has said what they want,
     * and having the page change under them because the sun went down would
     * undo the choice they made to stop exactly that.
     */
    test('theme: the OS changing re-themes a page with nothing stored', async ({ page }) => {
      const report = await arrive(page, { url: p.url, stored: null, colorScheme: 'light' })
      expect(report.attribute, 'the page did not start light').toBe(LIGHT)

      await page.emulateMedia({ colorScheme: 'dark' })
      // The change event reaches the page's listeners as the emulation is
      // applied, so once the media query matches the answer is already settled
      // and there is nothing to wait out.
      await page.waitForFunction(() => matchMedia('(prefers-color-scheme: dark)').matches)

      const after = await page.evaluate(themeReport)
      expect(
        after.attribute,
        `${p.name} was following the OS, the OS went dark, and the page stayed ${after.attribute}. ` +
          `watchSystemTheme() is not wired into init().`,
      ).toBe(DARK)
      expectDarkSurfaces(after, `${p.name} should follow the OS to dark while nothing is stored`)
    })

    test('theme: the OS changing leaves a stored choice alone', async ({ page }) => {
      const report = await arrive(page, { url: p.url, stored: LIGHT, colorScheme: 'light' })
      expect(report.attribute, 'the page did not start light').toBe(LIGHT)

      await page.emulateMedia({ colorScheme: 'dark' })
      await page.waitForFunction(() => matchMedia('(prefers-color-scheme: dark)').matches)

      const after = await page.evaluate(themeReport)
      expect(
        after.attribute,
        `${p.name} has light stored explicitly and turned ${after.attribute} when the OS did. ` +
          `A stored choice outranks the OS, including a change to it made later.`,
      ).toBe(LIGHT)
      expectLightSurfaces(after, `${p.name} has light stored explicitly and should have stayed light`)
    })
  })
}

/**
 * The no-script path.
 *
 * With JavaScript off there is no snippet, no theme.js and no [data-theme], and
 * the guarded @media (prefers-color-scheme: dark) block in the token layer is
 * the only thing left reading the preference. It is also the only one of the
 * five places nothing else exercises, because every other test in this suite
 * runs with script enabled and an attribute set, which is precisely the state
 * the guard turns the block off in.
 *
 * Both directions again: a block that applied unconditionally would give a dark
 * page under a light OS, and nothing else here would notice.
 */
test.describe('with JavaScript disabled', () => {
  test.use({ javaScriptEnabled: false })

  for (const p of NO_SCRIPT_PAGES) {
    test(`${p.name}: an OS set to dark still yields dark surfaces`, async ({ page }) => {
      const report = await arrive(page, { url: p.url, stored: null, colorScheme: 'dark' })

      expect(
        report.mainTextLength,
        `${p.name} rendered nothing without script, so its colours prove nothing. It should not ` +
          `be in NO_SCRIPT_PAGES.`,
      ).toBeGreaterThan(0)
      expect(
        report.attribute,
        'data-theme is set, so a script ran and this is not the no-script path',
      ).toBeNull()

      expectDarkSurfaces(
        report,
        `${p.name} has no script and an OS set to dark, so the @media block in the token layer ` +
          `is the only thing that can answer and it should have answered dark`,
      )
      // light dark, not dark: the used value is the browser's to pick, and it
      // picks dark from the same preference. Pinning it to one keyword here
      // would stop the no-script page from following the OS at all.
      expect(
        report.colorScheme,
        `:root should offer both schemes so the native controls follow the OS, and it offers ` +
          `${report.colorScheme}`,
      ).toBe('light dark')
    })

    test(`${p.name}: an OS set to light still yields light surfaces`, async ({ page }) => {
      const report = await arrive(page, { url: p.url, stored: null, colorScheme: 'light' })

      expect(report.mainTextLength, `${p.name} rendered nothing without script`).toBeGreaterThan(0)
      expect(report.attribute, 'data-theme is set, so a script ran').toBeNull()
      expectLightSurfaces(
        report,
        `${p.name} has no script and an OS set to light, so light is the fallback and the dark ` +
          `@media block should not have applied`,
      )
    })
  }
})
