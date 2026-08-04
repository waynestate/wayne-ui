#!/usr/bin/env node
/**
 * Copy the built stylesheet, runtime, sprite and marks into the examples that
 * carry their own copy.
 *
 * apps/examples/static-html and apps/examples/raw-php are deliberately
 * self-contained: no build step, no package manager, no network request outside
 * their own folder. That is the whole point of them, and it means they hold a
 * copy of packages/css/dist rather than importing it.
 *
 * A copy goes stale by doing nothing at all, which is the easiest way for it to
 * happen and exactly how WayneUI 1.x ended up shipping a 2017 snapshot of the
 * masthead for nine years. So this is a generator with a check, the same shape
 * as scripts/extract-contract.mjs:
 *
 *   node scripts/sync-example-assets.mjs            copy
 *   node scripts/sync-example-assets.mjs --check    fail if stale
 *
 * The check also runs inside the accessibility suite, because a suite pointed at
 * a stale stylesheet is gating something no consumer will ever receive.
 */
import { cpSync, readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DIST = join(ROOT, 'packages', 'css', 'dist')
const EXAMPLES = ['static-html', 'raw-php']
const TARGET = (app) => join(ROOT, 'apps', 'examples', app, 'assets', 'wayne-ui')

if (!existsSync(DIST)) {
  throw new Error('packages/css must be built first. Run `pnpm build`.')
}

const entries = readdirSync(DIST, { withFileTypes: true }).filter((d) => !d.name.startsWith('.'))
const check = process.argv.includes('--check')
const stale = []
let copied = 0

const differs = (from, to) => {
  if (!existsSync(to)) return true
  if (statSync(from).isDirectory()) {
    return readdirSync(from).some((name) => differs(join(from, name), join(to, name)))
  }
  return Buffer.compare(readFileSync(from), readFileSync(to)) !== 0
}

for (const app of EXAMPLES) {
  for (const entry of entries) {
    const from = join(DIST, entry.name)
    const to = join(TARGET(app), entry.name)

    if (check) {
      if (differs(from, to)) stale.push(`apps/examples/${app}/assets/wayne-ui/${entry.name}`)
      continue
    }

    cpSync(from, to, { recursive: true })
    copied++
  }
}

if (check) {
  if (stale.length) {
    throw new Error(
      `${stale.length} example asset(s) are out of date with packages/css/dist:\n` +
        stale.map((f) => `  ${f}`).join('\n') +
        `\n\nRun: node scripts/sync-example-assets.mjs\n` +
        `The examples are what the accessibility suite measures, so a stale copy ` +
        `means the gate is testing a stylesheet nobody will receive.`,
    )
  }
  console.log(`example assets: up to date (${EXAMPLES.join(', ')})`)
} else {
  console.log(`example assets: ${copied} item(s) -> ${EXAMPLES.join(', ')}`)
}
