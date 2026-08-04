#!/usr/bin/env node
/**
 * Build the showcase site so the gate measures this commit.
 *
 * Without this step the suite measures whatever `apps/site/dist` happens to
 * contain, which on a developer's machine is the last build they ran and may be
 * days old. A gate that reports on a stale artefact is worse than no gate: it
 * reports green for a page that no longer exists in that form.
 *
 * `generate` then `vite build`, rather than the package's own `build` script.
 * That script also builds VitePress, packs it into dist/docs and assembles the
 * Citadel artefact, all of which is a minute of work that this suite does not
 * measure: the documentation has its own gate. pack-citadel.mjs copies dist
 * verbatim into citadel/public, so the pages built here are the pages that
 * deploy.
 */
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SITE_PAGES, SITE_ROOT } from './src/showcase.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = join(HERE, '..', '..')
const PACKAGE = '@waynestate/wayne-ui-site'

const step = (message) => process.stdout.write(`showcase: ${message}\n`)

const run = (args) =>
  execFileSync('pnpm', args, { cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' })

// The token stylesheet, the icon sprite, the marks and the generated gallery,
// component and token data. The generators read packages/*/dist, so a missing
// package build fails here with its own message rather than as a page that
// renders unstyled two steps later.
step('generating the site assets and data')
run(['--filter', PACKAGE, 'run', 'generate'])

step('building the site')
run(['--filter', PACKAGE, 'exec', 'vite', 'build'])

const missing = SITE_PAGES.filter((page) => !existsSync(join(SITE_ROOT, page.source)))
if (missing.length) {
  process.stderr.write(
    `\nThe build produced no document for:\n` +
      missing.map((page) => `  ${page.name}: ${join(SITE_ROOT, page.source)}`).join('\n') +
      `\nEvery registered page must be an input in apps/site/vite.config.js.\n`,
  )
  process.exit(1)
}

step(`${SITE_PAGES.length} pages ready`)
