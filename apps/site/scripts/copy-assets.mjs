#!/usr/bin/env node
/**
 * Bring in everything the site serves that it does not author.
 *
 * Nothing here is committed. A second copy of the sprite, the marks or a
 * template is a second copy that goes stale, and a stale copy has no way to
 * tell you it is stale. That is exactly how WayneUI 1.x ended up shipping a
 * 2017 snapshot of the university masthead for nine years (ADR-0004).
 *
 * Four things get copied:
 *
 *   packages/css/dist/{icons.svg,marks}  ->  public/assets/wayne-ui/
 *       The site's own chrome uses these, the same way an application would.
 *
 *   packages/css/dist/*                  ->  public/v2/
 *       The template gallery and the component preview frames link the real
 *       stylesheet from here, so what they render is the file a consumer
 *       downloads rather than a bundled copy Vite has rewritten.
 *
 *   php/standalone/wayne-ui.php          ->  public/v2/wayne-ui.php
 *                                            public/v2/releases/<version>/wayne-ui.php
 *       The raw-PHP path's one file, published beside the CSS. The versioned
 *       folder takes its number from the WSU_WAYNE_UI constant in the file,
 *       stays committed once written, and is kept out of the wipe below: a
 *       published release never changes, so a folder whose bytes no longer
 *       match its tag fails the build.
 *
 *   apps/examples/static-html/*.html     ->  public/examples/
 *       The two templates, served verbatim so the gallery can show them
 *       full-screen. They are the markup contract; showing anything other
 *       than the actual file would defeat the point.
 *
 *       Under /examples/ and not /templates/, because /templates/ is a page of
 *       this site. Both wanted to be index.html in the same directory, and the
 *       Vite build won, so the template gallery loaded itself into its own
 *       frame, twice, and looked plausible doing it.
 *
 *   packages/registry/dist/r/*.json      ->  public/r/
 *       The shadcn-vue registry, which the CLI reads by URL.
 *
 *       Here rather than with the documentation, because the documentation now
 *       lives at /docs and the registry URL is a command somebody types:
 *       `npx shadcn-vue add https://wayneui.apps.wayne.edu/r/wsu-theme.json`.
 *       It belongs beside /v2 with the other things other people's projects
 *       fetch, not inside the pages that describe them.
 */
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { currentBytes, currentVersion, publishRelease, verifyReleases } from '../../../scripts/php-releases.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const APP = join(HERE, '..')
const ROOT = join(APP, '..', '..')
const CSS_DIST = join(ROOT, 'packages', 'css', 'dist')
const TEMPLATES = join(ROOT, 'apps', 'examples', 'static-html')

if (!existsSync(join(CSS_DIST, 'wayne-ui.css'))) {
  throw new Error(
    'packages/css is not built. Run: pnpm --filter @waynestate/wayne-ui-css build',
  )
}

/** Replace rather than merge, so a file deleted upstream disappears here too. */
function replace(from, to) {
  rmSync(to, { recursive: true, force: true })
  mkdirSync(dirname(to), { recursive: true })
  cpSync(from, to, { recursive: true })
}

/* --------------------------------------------- the site's own chrome assets */

const chrome = join(APP, 'public', 'assets', 'wayne-ui')
mkdirSync(chrome, { recursive: true })
replace(join(CSS_DIST, 'icons.svg'), join(chrome, 'icons.svg'))
replace(join(CSS_DIST, 'marks'), join(chrome, 'marks'))

/*
 * The WayneUI mark itself, from brand/. Deliberately not shipped in
 * packages/css: it identifies this project, and an application built with the
 * design system should carry the university marks rather than ours.
 */
const BRAND = join(ROOT, 'brand')
mkdirSync(join(APP, 'public', 'brand'), { recursive: true })
for (const f of ['mark.svg', 'mark-mono.svg', 'mark-reverse.svg', 'avatar.png']) {
  copyFileSync(join(BRAND, f), join(APP, 'public', 'brand', f))
}

/* ------------------------------------- the stylesheet, served as a consumer gets it */

const V2 = join(APP, 'public', 'v2')
const RELEASES = join(V2, 'releases')
const STASH = join(APP, '.v2-releases-stash')

/**
 * Earlier releases stay published.
 *
 * The wipe below replaces public/v2 wholesale, and the released files under
 * releases/ are committed precisely so they survive. They are moved out of the
 * way for the duration of the replace and put back after it, rather than
 * re-copied from somewhere that could drift. A crashed run leaves the stash
 * behind; the next run clears it before stashing again.
 */
if (existsSync(RELEASES)) {
  rmSync(STASH, { recursive: true, force: true })
  cpSync(RELEASES, STASH, { recursive: true })
  rmSync(RELEASES, { recursive: true, force: true })
}

replace(CSS_DIST, V2)

if (existsSync(STASH)) {
  cpSync(STASH, RELEASES, { recursive: true })
  rmSync(STASH, { recursive: true, force: true })
}

/**
 * The standalone PHP, published beside the CSS.
 *
 * /v2/wayne-ui.php floats with the latest 2.x, the way wayne-ui.css does.
 * /v2/releases/<version>/wayne-ui.php is the same bytes under the release
 * number the file stamps itself with, so an application can pin a release at
 * a static URL and a tool can read the version off the URL. Bytes are
 * normalized to the line endings git stores, so a CRLF checkout publishes the
 * same file as an LF one.
 */
const phpBytes = currentBytes()
const phpVersion = currentVersion()
verifyReleases(RELEASES)
publishRelease(RELEASES, phpVersion, phpBytes)
writeFileSync(join(V2, 'wayne-ui.php'), phpBytes)

/* ------------------------------------------------------------- the templates */

/**
 * Nothing copied into public/ may sit where a page of this site sits.
 *
 * Vite copies public/ into dist/ and then writes the built documents over the
 * top, so a collision does not error. It resolves silently in the build's
 * favor, and the first symptom was the template gallery rendering itself
 * inside its own frame, twice, which looked entirely plausible until somebody
 * read the frame.
 */
const PAGE_DIRECTORIES = ['components', 'templates', 'tokens', 'accessibility', 'docs']
const COPIED_DIRECTORIES = ['assets', 'v2', 'examples', 'r']

const collisions = COPIED_DIRECTORIES.filter((dir) => PAGE_DIRECTORIES.includes(dir))
if (collisions.length) {
  throw new Error(
    `public/${collisions.join(', public/')} would be overwritten by a page of this site. ` +
      'Copy it somewhere else, or rename the page.',
  )
}

const templateDir = join(APP, 'public', 'examples')
rmSync(templateDir, { recursive: true, force: true })
mkdirSync(templateDir, { recursive: true })

for (const file of ['index.html', 'public-app.html']) {
  const source = join(TEMPLATES, file)
  if (!existsSync(source)) {
    throw new Error(`Missing template: ${source}`)
  }

  /**
   * The only edit: the asset prefix.
   *
   * The templates link `assets/wayne-ui/...` relative to themselves, which is
   * what a consumer copying three files into a folder actually writes. Served
   * from /examples/ here, that path would resolve into the site's own copy of
   * the sprite instead of the one under /v2/. Pointing them at /v2/ keeps the
   * markup identical and makes the file they load unambiguous.
   */
  const html = readFileSync(source, 'utf8').replaceAll('assets/wayne-ui/', '/v2/')
  writeFileSync(join(templateDir, file), html)
}

/* -------------------------------------------------------------- the registry */

/**
 * Not fatal when it is absent. packages/registry may not have produced output
 * yet and the rest of the site does not depend on it, but the warning is loud
 * because a silently missing registry looks like a working site right up until
 * somebody runs `shadcn-vue add` against a 404.
 */
const REGISTRY_DIST = join(ROOT, 'packages', 'registry', 'dist', 'r')
const registryOut = join(APP, 'public', 'r')
let registryItems = 0

if (existsSync(REGISTRY_DIST)) {
  replace(REGISTRY_DIST, registryOut)
  registryItems = readdirSync(registryOut).filter((f) => f.endsWith('.json')).length
} else {
  rmSync(registryOut, { recursive: true, force: true })
  console.warn(
    'site: /r SKIPPED. packages/registry/dist/r does not exist, so the site will 404 on\n' +
      '      /r/*.json. Build packages/registry and run this again.',
  )
}

/**
 * The front page's own static files: the marks hung on its wall, stack-env.js,
 * and the agent-ready set (index.md, llms.txt, llms-full.txt, robots.txt,
 * sitemap.xml). They live in static/ because public/ is generated and this
 * folder is authored. Copied over, never replacing a whole directory, so the
 * generated assets next to them stay.
 */
const STATIC = join(APP, 'static')
if (existsSync(STATIC)) cpSync(STATIC, join(APP, 'public'), { recursive: true, force: true })

const bytes = readFileSync(join(CSS_DIST, 'wayne-ui.css')).byteLength
console.log(
  `site: copied wayne-ui.css (${(bytes / 1024).toFixed(1)} kB), the sprite, the marks, ` +
    `2 templates, ${registryItems} registry items and the standalone PHP (release ${phpVersion})`,
)
