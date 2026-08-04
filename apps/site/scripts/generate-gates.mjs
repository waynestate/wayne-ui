#!/usr/bin/env node
/**
 * The accessibility figures, generated from the suite itself.
 *
 * src/lib/gates.mjs used to carry these numbers as literal strings, each with
 * a comment naming the date it was last checked by hand. The suite grew six
 * whole files that the hand-written table never learned about, and the eight
 * files it did know about grew past the counts it recorded for them, so the
 * hero on the home page quoted 465 while `pnpm test:a11y` ran 743. Nobody
 * edited the wrong number in; the right number changed under a page that had
 * no way to notice.
 *
 * This asks Playwright itself, with `--list`, which builds the same test tree
 * `test:a11y` runs without starting a browser or a single example server. That
 * is the distinction that makes this affordable in a `vite build`: running the
 * suite takes minutes, listing it takes under a second, and the count either
 * one produces is the same count, because it is the same test tree.
 *
 * Every browser suite is listed, not only the ones that happen to live in the
 * default Playwright configuration. The showcase gate is a configuration of its
 * own, because its server is this site rather than the five example
 * applications, and counting only the default one published a figure that was
 * short by the entire suite measuring the page the figure appears on.
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// The suite's own list of the pages it measures, so the figure on the page
// cannot describe a matrix the suite has grown out of.
import { SITE_PAGES } from '../../a11y/src/showcase.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const APP = join(HERE, '..')
const ROOT = join(APP, '..', '..')
const A11Y = join(ROOT, 'apps', 'a11y')

/** Total specs under a suite node, including every nested describe block. */
function countSpecs(suite) {
  let total = (suite.specs ?? []).length
  for (const child of suite.suites ?? []) total += countSpecs(child)
  return total
}

/** `{ 'axe.spec.mjs': 90, ... }`, the number of tests Playwright will run per file. */
function list(args) {
  const raw = execFileSync(
    join(A11Y, 'node_modules', '.bin', 'playwright'),
    ['test', ...args, '--list', '--reporter=json'],
    { cwd: A11Y, encoding: 'utf8' },
  )
  const report = JSON.parse(raw)
  const byFile = {}
  for (const suite of report.suites) {
    byFile[suite.file] = (byFile[suite.file] ?? 0) + countSpecs(suite)
  }
  return { byFile, total: report.stats.skipped }
}

const examples = list(['--project=a11y'])
const visual = list(['--project=visual'])
const showcase = list(['--config', 'playwright.showcase.config.mjs'])

const data = {
  $generated: 'apps/site/scripts/generate-gates.mjs from `playwright test --list` in apps/a11y',
  browserTests: examples.total + showcase.total,
  exampleTests: examples.total,
  showcaseTests: showcase.total,
  showcasePages: SITE_PAGES.length,
  visualTests: visual.total,
  byFile: examples.byFile,
  byShowcaseFile: showcase.byFile,
}

const out = join(APP, 'src', 'generated')
mkdirSync(out, { recursive: true })
writeFileSync(join(out, 'gates.json'), `${JSON.stringify(data, null, 2)}\n`)

console.log(
  `site: gates from apps/a11y, ${data.browserTests} browser tests ` +
    `(${data.exampleTests} across ${Object.keys(data.byFile).length} example files, ` +
    `${data.showcaseTests} across ${Object.keys(data.byShowcaseFile).length} showcase files), ` +
    `${data.visualTests} visual snapshots`,
)
