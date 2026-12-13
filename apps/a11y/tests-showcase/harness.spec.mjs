/**
 * The showcase gate, checked against the showcase.
 *
 * Everything else in this directory measures five pages. If that list stops
 * matching the site, or a page stops loading its stylesheet, every one of those
 * measurements still passes: an unstyled page has no contrast problems, no
 * overflow and nothing clipped, and a page that has quietly left the list has no
 * problems at all.
 */
import { test, expect } from '@playwright/test'
import { join } from 'node:path'
import { SITE_PAGES, SITE_ROOT, THEMES, VIEWPORTS, authoredPages } from '../src/showcase.mjs'

test.describe('coverage', () => {
  test('every page the site authors is in the matrix', () => {
    const registered = SITE_PAGES.map((page) => page.source).sort()
    const authored = authoredPages()

    expect(
      authored,
      `apps/site authors ${authored.length} page(s) and this suite gates ${registered.length}. ` +
        `A page that builds and deploys without being measured is how the showcase came to have ` +
        `no gate at all. Register it in src/showcase.mjs.\n` +
        `    authored:   ${authored.join(', ')}\n` +
        `    registered: ${registered.join(', ')}`,
    ).toEqual(registered)
  })

  test('both themes and all three viewports are covered', () => {
    expect(THEMES.map((theme) => theme.name).sort()).toEqual(['dark', 'light'])
    expect(VIEWPORTS.map((viewport) => viewport.width)).toEqual([320, 768, 1440])
  })

  test('the build under test is the build that deploys', () => {
    expect(
      SITE_ROOT.endsWith(join('apps', 'site', 'dist')),
      `the suite is pointed at ${SITE_ROOT}, which is not the directory pack-citadel.mjs copies ` +
        `into the deployment`,
    ).toBe(true)
  })
})

test.describe('the pages actually load', () => {
  for (const page_ of SITE_PAGES) {
    test(`${page_.name}: no failed requests and no script errors`, async ({ page }) => {
      const failures = []
      const pending = new Map()
      let lastActivity = Date.now()
      page.on('request', (request) => {
        pending.set(request, Date.now())
        lastActivity = Date.now()
      })
      const settled = (request) => {
        pending.delete(request)
        lastActivity = Date.now()
      }
      page.on('requestfinished', settled)
      page.on('response', (response) => {
        if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`)
      })
      page.on('requestfailed', (request) => {
        settled(request)
        failures.push(`failed ${request.url()} (${request.failure()?.errorText})`)
      })
      page.on('pageerror', (error) => failures.push(`page error: ${error.message}`))

      const response = await page.goto(page_.url, { waitUntil: 'load' })

      // Asserted directly, because the rest of this suite would report a 404 as
      // a page with no landmarks, no headings and no title, which reads as a
      // catastrophic accessibility failure and is a missing file.
      expect(response.status(), `${page_.path} answered ${response.status()}`).toBe(200)

      await page.evaluate(() => document.fonts.ready)

      /**
       * The page has stopped asking for things: nothing in flight for half a
       * second, the same quiet window Playwright's `networkidle` waits for.
       *
       * Counted here rather than through `networkidle` because that one cannot
       * say what it is waiting on. On the shared arm64 runner /components/ once
       * sat in it until the two minute test timeout, and the log said only
       * "Test timeout exceeded", which names neither the request nor whether it
       * was slow or never coming. The component gallery settles in about half a
       * second here and in under three with the CPU throttled six times, so a
       * page still busy after a minute has a request that is not going to
       * finish, and the failure lists it.
       */
      const QUIET_MS = 500
      const DEADLINE_MS = 60_000
      const started = Date.now()
      while (pending.size > 0 || Date.now() - lastActivity < QUIET_MS) {
        if (Date.now() - started > DEADLINE_MS) {
          const now = Date.now()
          failures.push(
            ...[...pending].map(
              ([request, since]) =>
                `still loading after ${Math.round((now - since) / 1000)}s: ${request.method()} ${request.url()}`,
            ),
          )
          if (pending.size === 0) failures.push('the page never went half a second without a new request')
          break
        }
        await page.waitForTimeout(100)
      }

      expect(
        failures,
        `${page_.name} did not load cleanly:\n    ${failures.join('\n    ')}`,
      ).toEqual([])

      // The token layer resolved and the runtime ran. Both are preconditions for
      // every other file here, and both fail silently.
      const state = await page.evaluate(() => ({
        brand: getComputedStyle(document.documentElement).getPropertyValue('--wsu-brand').trim(),
        drawer:
          document.querySelector('[data-wsu-drawer-toggle]')?.getAttribute('aria-expanded') ?? null,
        main: !!document.querySelector('main'),
      }))

      expect(state.brand, 'the token layer did not load').not.toBe('')
      expect(state.drawer, 'theme.js did not wire up the drawer trigger').not.toBeNull()
      expect(state.main, 'the page rendered no main landmark, so Vue never mounted').toBe(true)
    })
  }

  /**
   * A page that stopped existing has to fail rather than pass.
   *
   * The server has no history fallback for exactly this reason, and this is the
   * assertion that says so. With one, a deleted page would be answered with the
   * home page and every gate here would go on passing against it under the old
   * name.
   */
  test('a path the site does not build is a 404, not the home page', async ({ page }) => {
    const response = await page.goto(`${SITE_PAGES[0].url}no-such-page/`)
    expect(response.status()).toBe(404)
  })
})
