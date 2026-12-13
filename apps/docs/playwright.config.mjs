import { defineConfig, devices } from '@playwright/test'

/**
 * The accessibility gate.
 *
 * Runs against the built site rather than the dev server, because the dev server
 * injects its own client and the thing being tested is what ships.
 *
 * Three widths in both themes is six passes per page. Most of the defects this
 * has caught were present at one width or in one theme only, and a single
 * 1440px light-mode run would have shipped every one of them.
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,

  /**
   * Two workers, not one per core.
   *
   * There are 378 axe tests here (63 pages times 2 themes times 3 viewport
   * projects, each asking about the page and its live previews in one load)
   * and one static server behind them. Saturating it has been
   * observed to take the server down partway through a run, and a refused or
   * truncated response renders as an empty document, which axe then reports as
   * a page with no title, no lang and no main landmark. That reads as a
   * serious accessibility defect and is not one, which is worse than a slower
   * run.
   *
   * 378 is not read from anywhere here; it is a comment, and a comment cannot
   * execute PAGES.length. 63 pages is the 13 fixed routes in tests/a11y.spec.mjs
   * plus one per entry in .vitepress/data/components.mjs (50 on 2026-11-06). If either
   * list grows this number is stale; re-run
   * `pnpm --filter @waynestate/wayne-ui-docs test:a11y -- --list` to recount.
   */
  workers: 2,
  reporter: process.env.CI ? [['html', { open: 'never' }], ['list']] : 'list',

  use: {
    // Includes /docs, because that is where the site is deployed and where
    // scripts/serve.mjs mounts it. A suite that exercised the build at a root
    // it is never served from would pass on URLs nobody can load.
    baseURL: 'http://127.0.0.1:4190/docs/',
    trace: 'retain-on-failure',
  },

  projects: [
    { name: 'mobile', use: { ...devices['Desktop Chrome'], viewport: { width: 320, height: 720 } } },
    { name: 'tablet', use: { ...devices['Desktop Chrome'], viewport: { width: 768, height: 900 } } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],

  /**
   * The readiness probe carries /docs, the same as baseURL above.
   *
   * scripts/serve.mjs mounts the build where it deploys and answers nothing at
   * the root, so a probe at http://127.0.0.1:4190 waits for a 200 that is never
   * coming, times out after two minutes and reports a web server that would not
   * start. The server had started. Nothing had asked it for a URL it serves.
   *
   * This suite has therefore not run since the documentation moved under /docs,
   * which is the same failure it exists to catch: a gate that reports nothing
   * while looking healthy.
   */
  /**
   * The build runs here, immediately before the server.
   *
   * `test:a11y` starts a server over `.vitepress/dist` and nothing puts a
   * current build in it, so run by hand this suite reports on whatever was last
   * built on that machine, which can be days old and can be a different branch.
   * CI happens to build first, so the gap only ever bit developers, and it bit
   * them by passing. The build takes nine seconds and the startup timeout is
   * two minutes.
   */
  webServer: {
    command: 'pnpm run build && pnpm run serve',
    url: 'http://127.0.0.1:4190/docs/',
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
