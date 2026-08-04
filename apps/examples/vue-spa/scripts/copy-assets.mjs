#!/usr/bin/env node
/**
 * Copy the icon sprite and the university marks into public/.
 *
 * They are not committed here. `@waynestate/wayne-ui-css` builds the
 * sprite by subsetting Lucide and copies the marks alongside it, and a second
 * copy checked into this example is a second copy that goes stale, which is
 * exactly how WayneUI 1.x ended up shipping a 2017 snapshot of the masthead.
 *
 * The fonts are not copied: the stylesheet this app imports is the bundled one
 * from dist/, so Vite sees the @font-face URLs, resolves them relative to that
 * file and fingerprints the woff2 files into the build itself.
 */
import { cpSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const APP = join(HERE, '..')
const CSS = join(APP, '..', '..', '..', 'packages', 'css', 'dist')
const TARGET = join(APP, 'public', 'assets', 'wayne-ui')

if (!existsSync(CSS)) {
  throw new Error(
    'packages/css must be built first. Run `pnpm --filter @waynestate/wayne-ui-css build`.',
  )
}

mkdirSync(TARGET, { recursive: true })
cpSync(join(CSS, 'icons.svg'), join(TARGET, 'icons.svg'))
cpSync(join(CSS, 'marks'), join(TARGET, 'marks'), { recursive: true })

console.log('vue-spa: copied icons.svg and marks/ into public/assets/wayne-ui/')
