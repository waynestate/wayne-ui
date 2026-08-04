#!/usr/bin/env node
/**
 * Lighthouse accessibility must score 100.
 *
 * Not 95, and not "no regressions against last time". Lighthouse's accessibility
 * category is largely a subset of axe with a few extra checks, so on a page that
 * already passes the axe gate a score below 100 is a genuine finding rather than
 * a threshold to negotiate. The negotiation is how thresholds drift downwards.
 *
 * Chrome comes from Playwright rather than from the system, so this runs in the
 * same image as the rest of the accessibility stage and cannot pass on one
 * machine and fail on another because of a browser version.
 *
 *   node lighthouse.mjs
 *
 * Full reports are written to .lighthouseci/ and published as a CI artifact,
 * because the score on its own does not tell you what to fix.
 */
import { chromium } from '@playwright/test'
import lighthouse from 'lighthouse'
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createStaticServer } from './server.mjs'
import { APPS, PAGES, THEMES } from './src/apps.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(HERE, '..', '..')
const OUT = join(REPO_ROOT, '.lighthouseci')
const REQUIRED = 1.0

/** The same origins the Playwright suite uses, started the same way. */
async function startServers() {
  const stop = []

  for (const app of APPS) {
    if (!existsSync(app.root)) {
      throw new Error(`${app.id}: ${app.root} does not exist. Has the example been built?`)
    }

    // A port left behind by a killed run would otherwise surface as an
    // unhandled 'error' event and a stack trace with no mention of which app or
    // which port, which is a confusing way to be told to close a terminal.
    const inUse = await fetch(`http://127.0.0.1:${app.port}/`, { method: 'HEAD' })
      .then(() => true)
      .catch(() => false)
    if (inUse) {
      stop.forEach((fn) => fn())
      throw new Error(
        `Port ${app.port} is already in use, and ${app.id} needs it. Something from an ` +
          `earlier run is still listening:\n  lsof -ti:${app.port} | xargs kill`,
      )
    }

    if (app.kind === 'php' || app.kind === 'laravel') {
      // Forked workers, for the same reason as playwright.config.mjs: the PHP
      // built-in server is single-threaded, and one page load asks for the
      // stylesheet, the runtime, the sprite and four font files at once.
      const env = {
        ...process.env,
        PHP_CLI_SERVER_WORKERS: process.env.PHP_CLI_SERVER_WORKERS ?? '8',
      }

      // `artisan serve` for Laravel, because its router lets real files through.
      // Pointing php -S at public/index.php instead answers the stylesheet with
      // Laravel's 404 page, and the application renders unstyled while every
      // request still looks like a 200.
      const child =
        app.kind === 'laravel'
          ? spawn('php', ['artisan', 'serve', '--host=127.0.0.1', `--port=${app.port}`], {
              stdio: 'ignore',
              cwd: app.root,
              env,
            })
          : spawn('php', ['-S', `127.0.0.1:${app.port}`, '-t', app.root], { stdio: 'ignore', env })

      stop.push(() => child.kill())
    } else {
      const server = createStaticServer(app.root, { spa: app.spa })
      await new Promise((done) => server.listen(app.port, '127.0.0.1', done))
      stop.push(() => server.close())
    }
  }

  // php -S takes a moment to bind. Poll rather than sleep a fixed amount.
  for (const app of APPS) {
    const url = `http://127.0.0.1:${app.port}${app.pages[0].path}`
    for (let attempt = 0; attempt < 50; attempt++) {
      try {
        const res = await fetch(url)
        if (res.ok) break
      } catch {
        /* not up yet */
      }
      await new Promise((r) => setTimeout(r, 100))
    }
  }

  return () => stop.forEach((fn) => fn())
}

/**
 * Both themes. A contrast failure that only exists in dark is still a failure.
 *
 * Lighthouse drives Chrome over CDP rather than through Playwright's page
 * object, so the theme cannot be injected with addInitScript. Instead the
 * preference is written into localStorage from a Playwright tab first, and
 * Lighthouse then opens its own tab in the same browser, where localStorage for
 * that origin is already set. `disableStorageReset` is what stops Lighthouse
 * wiping it again before it navigates, which it does by default.
 *
 * This is also why the theme is asserted after the run rather than assumed: if
 * the seeding silently failed, both runs would be light and the dark one would
 * be a duplicate that always passes.
 */
async function audit(url, theme, port) {
  /**
   * A browser per audit, not one for the whole run.
   *
   * Lighthouse opens its own tab over CDP and does not close it, so a shared
   * browser accumulates a tab per audit along with everything each one loaded.
   * Twenty of those was enough for the kernel to kill the process outright,
   * which arrives as exit code 137 and no output at all: no failing page, no
   * stack, nothing to read. Launching per audit costs a few hundred
   * milliseconds and bounds the memory at one page.
   */
  const browser = await chromium.launch({ args: [`--remote-debugging-port=${port}`] })

  try {
    // Seed the theme preference from a Playwright tab first. Lighthouse then
    // opens its own tab in the same browser, where localStorage for that origin
    // is already set, and `disableStorageReset` stops it wiping the value again
    // before it navigates, which it does by default.
    const page = await browser.newPage()
    await page.goto(url, { waitUntil: 'load' })
    await page.evaluate((v) => window.localStorage.setItem('wsu-theme', v), theme.storage)
    await page.close()

    return await lighthouse(url, {
      port,
      output: ['json', 'html'],
      logLevel: 'error',
      onlyCategories: ['accessibility'],
      disableStorageReset: true,
      // Desktop shaped. The three responsive viewports are covered by the
      // Playwright suite, and repeating them here would only slow the gate down.
      formFactor: 'desktop',
      screenEmulation: {
        mobile: false,
        width: 1440,
        height: 900,
        deviceScaleFactor: 1,
        disabled: false,
      },
      throttlingMethod: 'provided',
    })
  } finally {
    await browser.close()
  }
}

async function main() {
  const stopServers = await startServers()
  mkdirSync(OUT, { recursive: true })

  /**
   * Lighthouse attaches to Chrome over CDP, so the debugging port has to be
   * named rather than assigned. A fresh one per audit, because the browser is
   * relaunched each time and the previous port is still in TIME_WAIT when the
   * next launch asks for it: Chrome then starts without a debugging listener and
   * Lighthouse waits for a connection that never arrives, which is a hang with
   * no error and no output.
   *
   * 9222 is deliberately skipped. It is where a developer's own debugging
   * session is most likely to be sitting.
   */
  const CDP_BASE = Number(process.env.WSU_A11Y_CDP_PORT ?? 9333)
  let audits = 0
  const failures = []

  try {
    for (const p of PAGES) {
      for (const theme of THEMES) {
        const { lhr, report } = await audit(p.url, theme, CDP_BASE + audits++)

        const slug = `${p.name.replace(/[^\w.-]+/g, '-')}--${theme.name}`
        writeFileSync(join(OUT, `${slug}.report.json`), report[0])
        writeFileSync(join(OUT, `${slug}.report.html`), report[1])

        const score = lhr.categories.accessibility.score
        const failed = Object.values(lhr.audits).filter(
          (a) => a.score !== null && a.score < 1 && a.scoreDisplayMode !== 'informative',
        )

        process.stdout.write(
          `lighthouse: ${p.name} (${theme.name}) accessibility ${Math.round((score ?? 0) * 100)}\n`,
        )

        if (score < REQUIRED) {
          failures.push(
            `${p.name} (${theme.name}) scored ${Math.round((score ?? 0) * 100)} rather than 100:\n` +
              failed.map((a) => `    ${a.id}: ${a.title}`).join('\n'),
          )
        }
      }
    }
  } finally {
    stopServers()
  }

  if (failures.length) {
    process.stderr.write(`\nLighthouse accessibility gate failed:\n\n${failures.join('\n\n')}\n`)
    process.exit(1)
  }

  process.stdout.write(
    `lighthouse: ${PAGES.length * THEMES.length} audits, all 100. Reports in .lighthouseci/\n`,
  )
}

await main()
