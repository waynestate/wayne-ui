#!/usr/bin/env node
/**
 * Bring in everything the site serves that it does not author.
 *
 * Nothing here is committed. A second copy of the sprite, the marks or a
 * template is a second copy that goes stale, and a stale copy has no way to
 * tell you it is stale. That is exactly how WayneUI 1.x ended up shipping a
 * 2017 snapshot of the university masthead for nine years (ADR-0004).
 *
 * Three things get copied:
 *
 *   packages/css/dist/{icons.svg,marks}  ->  public/assets/wayne-ui/
 *       The site's own chrome uses these, the same way an application would.
 *
 *   packages/css/dist/*                  ->  public/v2/
 *       The template gallery and the component preview frames link the real
 *       stylesheet from here, so what they render is the file a consumer
 *       downloads rather than a bundled copy Vite has rewritten.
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

replace(CSS_DIST, join(APP, 'public', 'v2'))

/* ------------------------------------------------------------- the templates */

/**
 * Nothing copied into public/ may sit where a page of this site sits.
 *
 * Vite copies public/ into dist/ and then writes the built documents over the
 * top, so a collision does not error. It resolves silently in the build's
 * favour, and the first symptom was the template gallery rendering itself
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

const bytes = readFileSync(join(CSS_DIST, 'wayne-ui.css')).byteLength
console.log(
  `site: copied wayne-ui.css (${(bytes / 1024).toFixed(1)} kB), the sprite, the marks, ` +
    `2 templates and ${registryItems} registry items`,
)
