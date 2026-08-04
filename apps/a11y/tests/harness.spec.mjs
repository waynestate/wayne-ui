/**
 * The harness itself.
 *
 * Every gate in this directory is only as good as what it is pointed at. A page
 * list that quietly went empty, a stylesheet that 404ed, an example app added
 * without a serving strategy: each of those makes the whole suite pass, and an
 * unstyled page has no contrast problems, no overflow and nothing clipped.
 *
 * Same reasoning as the coverage block in the token contrast suite. A
 * requirement that can be removed by deleting something is not a requirement.
 */
import { test, expect } from '@playwright/test'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import {
  APPS,
  PAGES,
  CANONICAL,
  NO_SCRIPT_PAGES,
  PENDING,
  REGISTERED,
  THEMES,
  VIEWPORTS,
  REPO_ROOT,
  exampleDirectories,
} from '../src/apps.mjs'

test.describe('coverage', () => {
  test('both canonical templates are in the matrix', () => {
    const names = PAGES.map((p) => p.name)
    for (const required of CANONICAL) {
      expect(
        names,
        `${required} is not being tested, so the whole suite is measuring the wrong thing`,
      ).toContain(required)
    }
  })

  test('every example app on disk has a serving strategy', () => {
    const onDisk = exampleDirectories()
    const unregistered = onDisk.filter((dir) => !REGISTERED.has(dir))
    expect(
      unregistered,
      `apps/examples/${unregistered.join(', ')} exists but is not in src/apps.mjs, so it is not ` +
        `being gated. Add it there with the way it should be served.`,
    ).toEqual([])
    expect(onDisk.length, 'no example apps were found at all').toBeGreaterThan(0)
  })

  /**
   * The tripwire on PENDING.
   *
   * An example that cannot be served yet is listed rather than gated, and that
   * is only acceptable if it stops being acceptable by itself. Each entry names
   * the files whose arrival means the scaffold has become an application; the
   * moment one appears, this fails and the only way to make it pass is to
   * register the app properly.
   */
  for (const pending of PENDING) {
    test(`${pending.id} is still a scaffold, not an untested application`, () => {
      const root = join(REPO_ROOT, 'apps', 'examples', pending.id)
      const arrived = pending.absentWhileIncomplete.filter((f) => existsSync(join(root, f)))

      expect(
        arrived,
        `apps/examples/${pending.id} now has ${arrived.join(' and ')}, so it is no longer ` +
          `${pending.reason}. Move it from PENDING into APPS in src/apps.mjs with the way it ` +
          `should be served, or it ships without ever having been measured.`,
      ).toEqual([])
    })
  }

  test('both themes and all three viewports are covered', () => {
    expect(THEMES.map((t) => t.name).sort()).toEqual(['dark', 'light'])
    expect(VIEWPORTS.map((v) => v.width)).toEqual([320, 768, 1440])
  })

  /**
   * The no-script path is only measurable on pages that have content without
   * script, and that set is a judgement written down in src/apps.mjs rather
   * than something the harness can work out. If it empties, the @media
   * (prefers-color-scheme: dark) block in the token layer stops being tested by
   * anything at all, and it is the only thing that reads the preference when
   * the script does not run.
   */
  test('the no-script path still covers the canonical templates', () => {
    const names = NO_SCRIPT_PAGES.map((p) => p.name)
    for (const required of CANONICAL) {
      expect(
        names,
        `${required} renders without script and is no longer marked as such, so the token ` +
          `layer's prefers-color-scheme block is untested`,
      ).toContain(required)
    }
  })

  test('every registered app contributes pages', () => {
    for (const app of APPS) {
      expect(
        PAGES.filter((p) => p.app === app.id).length,
        `${app.id} is registered but contributes no pages`,
      ).toBeGreaterThan(0)
    }
  })
})

test.describe('the example assets are the built package', () => {
  /**
   * The static and raw-PHP examples carry a copy of packages/css/dist.
   *
   * If a copy drifts, this suite gates a stylesheet no consumer will ever
   * receive, and it drifts by doing nothing at all, which is the easiest way for
   * it to happen. Byte comparison rather than a version string, because a
   * version string is the part people remember to update.
   */
  const DIST = join(REPO_ROOT, 'packages', 'css', 'dist')
  const COPIES = ['static-html', 'raw-php']

  const files = existsSync(DIST)
    ? readdirSync(DIST, { withFileTypes: true })
        .filter((d) => d.isFile() && !d.name.startsWith('.'))
        .map((d) => d.name)
    : []

  test('packages/css/dist has been built', () => {
    expect(files.length, 'packages/css/dist is empty. Run `pnpm build` first.').toBeGreaterThan(4)
  })

  for (const app of COPIES) {
    for (const file of files) {
      test(`${app}: ${file} matches packages/css/dist`, () => {
        const copy = join(REPO_ROOT, 'apps', 'examples', app, 'assets', 'wayne-ui', file)
        expect(existsSync(copy), `${file} is missing from the ${app} example's assets`).toBe(true)
        expect(
          Buffer.compare(readFileSync(join(DIST, file)), readFileSync(copy)),
          `apps/examples/${app}/assets/wayne-ui/${file} differs from packages/css/dist/${file}. ` +
            `The example is being tested against a stylesheet that is not the one being ` +
            `published. Run: pnpm sync:assets`,
        ).toBe(0)
      })
    }
  }
})

test.describe('the pages actually load their assets', () => {
  for (const p of PAGES) {
    test(`${p.name}: no failed requests`, async ({ page }) => {
      const failures = []
      page.on('response', (r) => {
        if (r.status() >= 400) failures.push(`${r.status()} ${r.url()}`)
      })
      page.on('requestfailed', (r) => failures.push(`failed ${r.url()} (${r.failure()?.errorText})`))
      page.on('pageerror', (e) => failures.push(`page error: ${e.message}`))

      await page.goto(p.url, { waitUntil: 'load' })
      await page.evaluate(() => document.fonts.ready)
      await page.waitForLoadState('networkidle')

      expect(
        failures,
        `${p.name} did not load cleanly. An unstyled or script-less page passes most of this ` +
          `suite for the wrong reason:\n    ${failures.join('\n    ')}`,
      ).toEqual([])

      // The token layer resolved. An empty --wsu-brand means tokens.css never
      // arrived, and a page with no tokens has no contrast problems either.
      const brand = await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue('--wsu-brand').trim(),
      )
      expect(brand, 'the token layer did not load').not.toBe('')

      // And the runtime is running. Almost every overlay assertion in this
      // directory depends on theme.js having initialised.
      const wired = await page.evaluate(
        () => document.querySelector('[data-wsu-drawer-toggle]')?.getAttribute('aria-expanded') ?? null,
      )
      expect(wired, 'theme.js did not wire up the drawer trigger').not.toBeNull()
    })
  }
})
