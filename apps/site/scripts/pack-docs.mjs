#!/usr/bin/env node
/**
 * Put the built documentation inside the site's own build output.
 *
 *   apps/docs/.vitepress/dist  ->  apps/site/dist/docs
 *
 * The documentation used to be a second application on a second port that
 * deployed nowhere. The `pages:` job in .gitlab-ci.yml built it for GitLab
 * Pages, and this GitLab instance has no Pages and no runners, so the built
 * documentation has never been served anywhere at all. It is part of this
 * deployment now, under /docs.
 *
 * This runs between `vite build` and pack-citadel.mjs, so the copy is already
 * in dist by the time the Citadel artefact is assembled and nothing has to
 * remember to do it afterwards. With no runners, a step somebody has to
 * remember is a step that does not happen.
 *
 * It does not build the documentation. The package script does that first, so
 * a failure there stops the whole build with the real error rather than with a
 * missing directory two steps later.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const APP = join(HERE, '..')
const ROOT = join(APP, '..', '..')
const DOCS_DIST = join(ROOT, 'apps', 'docs', '.vitepress', 'dist')
const OUT = join(APP, 'dist', 'docs')

if (!existsSync(join(DOCS_DIST, 'index.html'))) {
  throw new Error(
    'apps/docs/.vitepress/dist is missing or empty. Run ' +
      '`pnpm --filter @waynestate/wayne-ui-docs build` first.',
  )
}

/**
 * The documentation must be built for /docs, not for a root of its own.
 *
 * A wrong `base` is the failure this whole change is most likely to have: the
 * home page looks perfect, because its own markup is relative to itself, and
 * the second click 404s. Checking the rendered home page for an asset URL that
 * carries the prefix catches it here, at build time, rather than leaving it to
 * whoever clicks twice.
 */
const home = readFileSync(join(DOCS_DIST, 'index.html'), 'utf8')
if (!home.includes('/docs/assets/')) {
  throw new Error(
    'The documentation was built without base: "/docs/". Its assets would resolve ' +
      'against the showcase site instead. Check base in apps/docs/.vitepress/config.mjs.',
  )
}

/**
 * And it must have been folded into directory indexes.
 *
 * Without that, /docs/guide/static-html needs a RewriteRule, and a rewrite is
 * a loadable Apache module this project has already been burned by once. See
 * apps/docs/scripts/fold-clean-urls.mjs and CITADEL-HANDOFF.md.
 */
if (!existsSync(join(DOCS_DIST, 'guide', 'static-html', 'index.html'))) {
  throw new Error(
    'The documentation was not folded into directory indexes, so its clean URLs would ' +
      'need mod_rewrite. Check that the docs build runs scripts/fold-clean-urls.mjs.',
  )
}

rmSync(OUT, { recursive: true, force: true })
mkdirSync(dirname(OUT), { recursive: true })
cpSync(DOCS_DIST, OUT, { recursive: true })

const bytes = (dir) =>
  readdirSync(dir, { withFileTypes: true }).reduce((total, entry) => {
    const path = join(dir, entry.name)
    return total + (entry.isDirectory() ? bytes(path) : statSync(path).size)
  }, 0)

console.log(`site: dist/docs <- apps/docs/.vitepress/dist (${(bytes(OUT) / 1024 / 1024).toFixed(1)} MB)`)
