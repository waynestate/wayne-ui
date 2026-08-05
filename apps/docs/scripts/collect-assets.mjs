#!/usr/bin/env node
/**
 * Copy the files the docs site serves but does not author.
 *
 *   packages/css/dist/        ->  public/v2/     the versioned stylesheet bundle
 *   brand/                    ->  public/brand/  the WayneUI mark
 *
 * /v2 is copied into public/ rather than referenced across the workspace
 * because VitePress serves public/ in dev and copies it into dist on build,
 * which means the URL is identical in both, and a link that works locally
 * cannot 404 in production. Under this site's /docs base it is served at
 * /docs/v2, alongside the showcase site's own copy at /v2. They are the same
 * bytes from the same source, and the duplicate is deliberate: it is what lets
 * this site be built and read on its own without the showcase beside it.
 *
 * The live previews on the component pages load /v2/wayne-ui.css too. That is
 * deliberate. A preview styled by a copy of the CSS proves nothing about the
 * CSS that ships.
 *
 * Run by `predev` and `prebuild`, and safe to run repeatedly.
 */
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const DOCS = dirname(dirname(fileURLToPath(import.meta.url)))
const ROOT = join(DOCS, '..', '..')
const PUBLIC = join(DOCS, 'public')

const CSS_DIST = join(ROOT, 'packages', 'css', 'dist')
const BRAND = join(ROOT, 'brand')
const THEME = join(DOCS, '.vitepress', 'theme', 'generated')

const kb = (path) => `${(statSync(path).size / 1024).toFixed(1)} kB`

/** Replace rather than merge, so a file deleted upstream disappears here too. */
function replace(from, to) {
  rmSync(to, { recursive: true, force: true })
  mkdirSync(dirname(to), { recursive: true })
  cpSync(from, to, { recursive: true })
}

/* ------------------------------------------------------------------ /v2 */

if (!existsSync(CSS_DIST)) {
  // Hard failure. Every code sample on the site links /v2/wayne-ui.css, and a
  // docs site that documents a stylesheet it does not serve is worse than no
  // docs site.
  throw new Error(
    'packages/css/dist is missing. Run `pnpm --filter @waynestate/wayne-ui-css build` ' +
      'first (or `pnpm build` at the root), then build the docs.',
  )
}

replace(CSS_DIST, join(PUBLIC, 'v2'))

const bundle = join(PUBLIC, 'v2', 'wayne-ui.css')
if (!existsSync(bundle)) {
  throw new Error('packages/css/dist has no wayne-ui.css. The CSS build did not finish.')
}

console.log(`docs: /v2 <- packages/css/dist (wayne-ui.css ${kb(bundle)})`)

/* ------------------------------------------------------------------- /r */

/**
 * The registry is not copied here any more.
 *
 * This site is served from /docs, and the registry URL is a command somebody
 * types into a terminal:
 *
 *   npx shadcn-vue add https://apps.wayne.edu/wayne-ui/r/wsu-theme.json
 *
 * Burying that under /docs/r would move a published URL to make a directory
 * layout tidier. It is copied into the showcase site's own public directory
 * instead, by apps/site/scripts/copy-assets.mjs, which is where /v2 and the
 * other things other people's projects fetch already live.
 *
 * Anything left behind by an older build is removed, because a stale copy under
 * /docs/r would answer requests and look correct while drifting from the one
 * that ships.
 */
rmSync(join(PUBLIC, 'r'), { recursive: true, force: true })

/* --------------------------------------------------------------- /brand */

/**
 * The WayneUI mark, from brand/ at the workspace root.
 *
 * Deliberately not shipped in packages/css, for the same reason the showcase
 * site copies it from the same place: the mark identifies this project, and an
 * application built with the design system should carry the university marks
 * rather than ours. The docs site is this project, so it carries it.
 */
mkdirSync(join(PUBLIC, 'brand'), { recursive: true })
for (const f of ['mark.svg', 'mark-mono.svg', 'mark-reverse.svg']) {
  copyFileSync(join(BRAND, f), join(PUBLIC, 'brand', f))
}
console.log('docs: /brand <- brand (3 marks)')

/* ------------------------------------------------------------ the type */

/**
 * Lift the @font-face rules out of the bundle into a file the theme imports.
 *
 * The docs deliberately do not link wayne-ui.css, because two resets and two
 * theme mechanisms on one page would style the component previews by whichever
 * cascade won rather than by the file an application links. But the site should
 * still be set in Lato, or it reads as a different property from the one it
 * documents.
 *
 * Extracting rather than transcribing means the face set cannot drift: add a
 * weight to the package and the docs pick it up on the next run. The relative
 * `./fonts/` in the bundle becomes `/v2/fonts/`, which is where those files are
 * actually served from here. Vite recognizes that as a public-directory path
 * and rewrites it with the site's base when it builds, so the shipped rule
 * points at /docs/v2/fonts/ without this file having to know about the
 * subdirectory.
 */
const faces = readFileSync(bundle, 'utf8').match(/@font-face\s*\{[^}]*\}/g) ?? []
if (!faces.length) {
  throw new Error('No @font-face rules found in wayne-ui.css. The CSS build changed shape.')
}

mkdirSync(THEME, { recursive: true })
writeFileSync(
  join(THEME, 'fonts.css'),
  '/* Generated by scripts/collect-assets.mjs from packages/css/dist. Do not edit. */\n\n' +
    faces.join('\n\n').replaceAll("url('./fonts/", "url('/v2/fonts/") +
    '\n',
)
console.log(`docs: theme/generated/fonts.css <- ${faces.length} @font-face rules`)
