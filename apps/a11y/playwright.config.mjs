import { defineConfig, devices } from '@playwright/test'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { APPS } from './src/apps.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(HERE, '..', '..')

/**
 * One server per example app, on its own origin.
 *
 * Separate origins rather than one server with path prefixes, because the SPA
 * routes with history and links its assets from the root, so it only works at
 * the root of an origin. Playwright starts them all and waits for each before
 * any test runs, so a missing build fails as a startup error rather than as a
 * page of 404s that some later assertion trips over.
 *
 * PHP_CLI_SERVER_WORKERS is not optional. The PHP built-in server handles one
 * request at a time unless told otherwise, and a single page load asks for the
 * stylesheet, the runtime, the sprite and four font files at once, several pages
 * at a time. Against a single-threaded server those queue behind each other
 * until the browser gives up, and the suite crawls through the PHP apps with no
 * failure and no output to explain it.
 */
const PHP_WORKERS = process.env.PHP_CLI_SERVER_WORKERS ?? '8'

const COMMAND = {
  static: (app) =>
    `node server.mjs --root ${app.root} --port ${app.port}${app.spa ? ' --spa' : ''}`,
  php: (app) => `php -S 127.0.0.1:${app.port} -t ${app.root}`,
  // `artisan serve`, never `php -S ... public/index.php`. See src/apps.mjs.
  laravel: (app) => `php artisan serve --host=127.0.0.1 --port=${app.port}`,
}

const webServer = APPS.map((app) => ({
  command: COMMAND[app.kind](app),
  // Laravel's serve command has to run from the application root, because that
  // is where artisan, the autoloader and the .env are.
  cwd: app.kind === 'laravel' ? app.root : HERE,
  env: app.kind === 'static' ? undefined : { PHP_CLI_SERVER_WORKERS: PHP_WORKERS },
  url: `http://127.0.0.1:${app.port}${app.pages[0].path}`,
  /**
   * Always start fresh servers, never adopt one that happens to be listening.
   *
   * `pnpm verify` runs the accessibility, visual and Lighthouse suites one after
   * another, and each brings up its own servers. With reuse enabled the next run
   * would find the previous run's server still closing, decide it did not need
   * to start one, and then watch it exit: a hundred tests failing with
   * ERR_CONNECTION_REFUSED and nothing in the output to say why. Starting our
   * own costs milliseconds, and a genuinely occupied port now fails immediately
   * with a message that names it.
   */
  reuseExistingServer: false,
  // `php -S` logs every request, which buries the test output. Failures still
  // surface: a 404 is asserted on directly by tests/harness.spec.mjs.
  stdout: 'ignore',
  stderr: 'pipe',
  timeout: 60_000,
}))

/**
 * WayneUI accessibility and visual gates.
 *
 * `retries: 0` on purpose. A gate that passes on the second attempt has told you
 * the page is sometimes inaccessible, and retrying is how that becomes
 * invisible. If a spec here is flaky, the spec is wrong and needs fixing rather
 * than re-running.
 *
 * Two projects, so CI can report an accessibility failure separately from a
 * screenshot difference. They are different kinds of news, and `pnpm verify`
 * runs both.
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  /**
   * In CI, stop after 40 failures rather than run all of them.
   *
   * A green a11y:axe run takes about 14 minutes of a 30 minute job. A failing
   * test is slower than a passing one, because open() waits out its 10 second
   * settle timeout before it can say what is wrong, so a cause shared by a
   * whole example app turns into hundreds of 11 second failures. On 2026-12-10
   * that was 194 of them, the job hit the runner's timeout two thirds of the
   * way through, and the log ended in a timeout instead of a summary. Forty
   * failures is enough to see the pattern, ends the job in minutes, and still
   * fails it: this changes how fast the gate says no, never whether it does.
   * Locally the whole suite runs, so a fix can be checked against every page.
   */
  maxFailures: process.env.CI ? 40 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 120_000,
  expect: {
    timeout: 10_000,
    toHaveScreenshot: {
      // Font rasterisation differs by a hair between machines. A masthead that
      // changed colour or lost its wordmark moves far more than this.
      maxDiffPixelRatio: 0.01,
      animations: 'disabled',
      caret: 'hide',
      scale: 'css',
    },
  },
  outputDir: resolve(REPO_ROOT, 'test-results'),
  reporter: [
    ['list'],
    ['html', { outputFolder: resolve(REPO_ROOT, 'playwright-report'), open: 'never' }],
  ],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // Everything here is measured in CSS pixels. Target sizes, reflow widths and
    // zoom levels are all CSS-pixel quantities in WCAG.
    deviceScaleFactor: 1,
  },
  projects: [
    {
      name: 'a11y',
      testIgnore: /visual\.spec\.mjs/,
      use: { ...devices['Desktop Chrome'], deviceScaleFactor: 1 },
    },
    {
      name: 'visual',
      testMatch: /visual\.spec\.mjs/,
      use: { ...devices['Desktop Chrome'], deviceScaleFactor: 1 },
    },
  ],
  webServer,
})
