#!/usr/bin/env node
/**
 * Copy the built stylesheet, runtime, sprite and marks into every place that
 * carries its own copy rather than importing packages/css/dist directly.
 *
 * apps/examples/static-html and apps/examples/raw-php are deliberately
 * self-contained: no build step, no package manager, no network request outside
 * their own folder. That is the whole point of them, and it means they hold a
 * copy of packages/css/dist rather than importing it.
 *
 * php/resources/dist is the same idea for a different reason: it is what
 * WayneUiServiceProvider::registerPublishing() publishes into a consuming
 * Laravel application's public/vendor/wayne-ui, and it has to be inside php/
 * because that is what Composer actually ships. packages/ is export-ignore'd
 * out of the archive Packagist builds from a tag (see .gitattributes), so
 * packages/css/dist, which is gitignored and only ever produced by `pnpm
 * build`, was never inside it. A service provider that pointed there, as this
 * one used to, registered no publish tag at all on a real install: the assets
 * simply never existed where Composer put the code, `wayne-ui:install`
 * reported success anyway, and every icon and mark 404'd. See
 * qa/claims/install-laravel-blade.md.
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
const TARGETS = [
  join(ROOT, 'apps', 'examples', 'static-html', 'assets', 'wayne-ui'),
  join(ROOT, 'apps', 'examples', 'raw-php', 'assets', 'wayne-ui'),
  join(ROOT, 'php', 'resources', 'dist'),
]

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

for (const target of TARGETS) {
  for (const entry of entries) {
    const from = join(DIST, entry.name)
    const to = join(target, entry.name)

    if (check) {
      if (differs(from, to)) stale.push(to.slice(ROOT.length + 1))
      continue
    }

    cpSync(from, to, { recursive: true })
    copied++
  }
}

if (check) {
  if (stale.length) {
    throw new Error(
      `${stale.length} asset(s) are out of date with packages/css/dist:\n` +
        stale.map((f) => `  ${f}`).join('\n') +
        `\n\nRun: node scripts/sync-example-assets.mjs\n` +
        `The examples are what the accessibility suite measures and php/resources/dist ` +
        `is what a Composer install actually receives, so a stale copy of either means ` +
        `a gate, or a consumer, is looking at a stylesheet nobody built.`,
    )
  }
  console.log(`assets: up to date (${TARGETS.length} target(s))`)
} else {
  console.log(`assets: ${copied} item(s) copied -> ${TARGETS.length} target(s)`)
}
