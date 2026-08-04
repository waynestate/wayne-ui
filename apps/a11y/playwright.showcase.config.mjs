import { defineConfig, devices } from '@playwright/test'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SITE_PAGES, SITE_PORT, SITE_ROOT } from './src/showcase.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(HERE, '..', '..')

/**
 * The showcase gate, in a configuration of its own.
 *
 * Separate from playwright.config.mjs because that file's `webServer` block
 * starts all five example applications, two of which need Composer, a PHP
 * interpreter and a Laravel key before they will answer a request. Playwright
 * starts every server in a configuration regardless of which project is being
 * run, so folding the showcase in there would make a five minute PHP setup a
 * prerequisite for measuring a static site. This is the same arrangement the
 * documentation gate uses, and it is why a11y:site can sit next to a11y:docs in
 * the pipeline and need nothing but the built packages.
 *
 * The tests themselves are not a second copy of anything. They drive the same
 * probes in src/probes.mjs and the same open() in src/open.mjs as the example
 * suite, over the same THEMES and VIEWPORTS.
 */
export default defineConfig({
  testDir: './tests-showcase',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // A gate that passes on the second attempt has told you the page is sometimes
  // inaccessible. Same reasoning as playwright.config.mjs.
  retries: 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 120_000,
  expect: { timeout: 10_000 },
  outputDir: resolve(REPO_ROOT, 'test-results'),
  reporter: [
    ['list'],
    ['html', { outputFolder: resolve(REPO_ROOT, 'playwright-report'), open: 'never' }],
  ],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // Target sizes, reflow widths and zoom levels are CSS-pixel quantities in
    // WCAG, so the device pixel ratio is pinned to 1.
    deviceScaleFactor: 1,
  },
  projects: [
    {
      name: 'showcase',
      use: { ...devices['Desktop Chrome'], deviceScaleFactor: 1 },
    },
  ],
  /**
   * The same dependency-free static server the static-html example is served
   * with, pointed at the build.
   *
   * Not `vite preview`: that serves Vite's conventions rather than Apache's, and
   * a link that only works under it is broken in the deployment. server.mjs
   * answers a directory with its index.html and a missing file with a 404, which
   * is what Citadel's vhost does.
   *
   * `--spa` is deliberately absent. The showcase is a multi-page build, so a
   * request for a page that no longer exists must 404 rather than be answered
   * with the home page: a fallback would let a deleted page pass this suite
   * forever, testing the home page five times over under five names.
   */
  webServer: {
    command: `node server.mjs --root ${SITE_ROOT} --port ${SITE_PORT}`,
    cwd: HERE,
    url: SITE_PAGES[0].url,
    reuseExistingServer: false,
    stdout: 'ignore',
    stderr: 'pipe',
    timeout: 60_000,
  },
})
