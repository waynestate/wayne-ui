#!/usr/bin/env node
/**
 * The Lighthouse gate.
 *
 * Accessibility has to score 100. Not 95, and not "no regressions": the score is
 * a floor rather than a trend, and a gate that reports a delta is a gate that
 * gets ignored once it has been amber for a week.
 *
 * Lighthouse is a second opinion, not the main one. It runs a subset of the axe
 * rules the Playwright suite already runs, and its value is that it also catches
 * the things axe cannot see from the accessibility tree, such as a viewport meta
 * that disables zoom.
 */
import { chromium } from '@playwright/test'
import { spawnSync } from 'node:child_process'
import { existsSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const DOCS = dirname(dirname(fileURLToPath(import.meta.url)))
const DIST = join(DOCS, '.vitepress', 'dist')

if (!existsSync(DIST)) {
  console.error('No build to audit. Run `pnpm --filter @waynestate/wayne-ui-docs build` first.')
  process.exit(1)
}

/**
 * Through scripts/serve.mjs rather than Lighthouse's own static server.
 *
 * The build is served from /docs and every page is a directory index, so an
 * audit that mounted .vitepress/dist at the origin root would request assets
 * under /docs that are not there and score a page that failed to load. Using
 * the same fixture the accessibility suite uses means both gates see the URL
 * shape that ships, including the DirectoryIndex resolution the deployment
 * depends on.
 *
 * The URLs are the clean ones, with no .html anywhere. That is the point of the
 * folding step, and writing them this way means this file fails if it ever
 * stops happening.
 */
const config = {
  ci: {
    collect: {
      startServerCommand: 'node scripts/serve.mjs',
      url: [
        'http://127.0.0.1:4190/docs/',
        'http://127.0.0.1:4190/docs/tokens',
        'http://127.0.0.1:4190/docs/theming',
        'http://127.0.0.1:4190/docs/components/',
        'http://127.0.0.1:4190/docs/components/button',
        'http://127.0.0.1:4190/docs/accessibility',
        'http://127.0.0.1:4190/docs/migrating',
      ],
      numberOfRuns: 1,
      settings: {
        onlyCategories: ['accessibility'],
        // CI runs as root, where Chrome refuses to start without --no-sandbox.
        // Containers get a small /dev/shm, so Chrome writes shared memory to /tmp instead.
        chromeFlags: '--no-sandbox --headless=new --disable-dev-shm-usage',
      },
    },
    assert: {
      assertions: {
        // 1 means 100. Nothing below it passes.
        'categories:accessibility': ['error', { minScore: 1 }],
      },
    },
    upload: { target: 'filesystem', outputDir: '.lighthouseci' },
  },
}

const configPath = join(DOCS, 'lighthouserc.json')
writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`)

// Chrome comes from Playwright rather than from the system, the same as
// apps/a11y/lighthouse.mjs, so this gate runs in the Playwright image with no
// system Chrome installed. An existing CHROME_PATH still wins.
const env = {
  ...process.env,
  CHROME_PATH: process.env.CHROME_PATH || chromium.executablePath(),
}

const result = spawnSync('lhci', ['autorun', `--config=${configPath}`], {
  cwd: DOCS,
  stdio: 'inherit',
  shell: true,
  env,
})

process.exit(result.status ?? 1)
