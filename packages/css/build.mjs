#!/usr/bin/env node
/**
 * WayneUI CSS build.
 *
 * Produces the self-contained bundle the no-build audience links directly:
 *
 *   dist/wayne-ui.css        tokens + fonts + base + chrome + components
 *   dist/wayne-ui-theme.js   theme switching and the drawer, no dependencies
 *   dist/icons.svg           icon sprite, subset to what the components use
 *   dist/fonts/*.woff2       self-hosted Lato
 *   dist/marks/*.svg         the university marks
 *
 * The bundle has to work with no network access to anything but the copied
 * files, so nothing here emits a CDN reference: that requirement is asserted
 * at the end of this script rather than left to a code review.
 */
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(fileURLToPath(import.meta.url))
const SRC = join(ROOT, 'src')
const DIST = join(ROOT, 'dist')
const TOKENS = join(ROOT, '..', 'tokens', 'dist', 'tokens.css')

if (!existsSync(TOKENS)) {
  throw new Error('packages/tokens must be built first: run `pnpm --filter ...-tokens build`.')
}

/* ------------------------------------------------------------ 1. bundle */

/**
 * Cascade layers, in priority order.
 *
 * Layers rather than source order or specificity, because WayneUI has to
 * compose predictably with Tailwind, daisyUI and shadcn-vue, all of which use
 * layers themselves. Chrome outranks components so that a layout rule (a docked
 * sidebar hiding its own close button) beats a component's own display, without
 * anyone escalating selectors to win. An application's unlayered CSS still
 * overrides all of it, which is the behavior a consumer expects.
 *
 * Tokens and @font-face stay unlayered: custom properties and font
 * registrations are not subject to the cascade in a way layering would help,
 * and layering @font-face is a common source of confusion.
 *
 * form-reset.css is the one part whose layer differs between the two entries.
 * `entry` is the layer src/index.css must give it: Tailwind's own `base`,
 * below daisyUI. Nothing but WayneUI is in this bundle, so here it nests at the
 * bottom of wsu.base. form-reset.css says why it matters.
 */
const LAYERS = ['base', 'components', 'chrome']
const PARTS = [
  { file: 'fonts.css', layer: null },
  { file: 'form-reset.css', layer: 'base.base', entry: 'base' },
  { file: 'base.css', layer: 'base' },
  { file: 'components.css', layer: 'components' },
  { file: 'chrome.css', layer: 'chrome' },
]

/** Indent a stylesheet by one level so the wrapping @layer block reads cleanly. */
const indent = (text) => text.replace(/^(?!\s*$)/gm, '  ')

const banner = `/*!
 * WayneUI ${JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version}: Wayne State University design system
 *
 * Self-contained: this file plus ./fonts, ./marks and ./icons.svg need no
 * network access and no build step. Link it and write HTML.
 *
 * Colors come from the WSU Identity Style Guide and every semantic pairing in
 * here is contrast-tested in both light and dark themes before release.
 *
 * MIT licensed. Wayne State trademarks are not covered by that license.
 */
`

let css = banner
// Declaring the order up front means it holds regardless of which layers
// actually get content, and regardless of import order downstream.
css += `\n@layer ${LAYERS.map((l) => `wsu.${l}`).join(', ')};\n\n`
css += readFileSync(TOKENS, 'utf8')

for (const { file, layer } of PARTS) {
  const body = readFileSync(join(SRC, file), 'utf8')
  css += `\n\n/* ${'='.repeat(70)}\n   ${file}${layer ? `: @layer wsu.${layer}` : ''}\n   ${'='.repeat(70)} */\n\n`
  css += layer ? `@layer wsu.${layer} {\n${indent(body)}\n}\n` : body
}

// The bundle sits next to its assets in dist/, one level up from src/.
css = css.replace(/url\('\.\.\/assets\/fonts\//g, "url('./fonts/")
css = css.replace(/url\('\.\.\/assets\/marks\//g, "url('./marks/")

mkdirSync(DIST, { recursive: true })
writeFileSync(join(DIST, 'wayne-ui.css'), css)

mkdirSync(DIST, { recursive: true })

/* ------------------------------------------- 1b. official chrome bundle */

/**
 * The same stylesheet with the official Wayne State header and footer compiled
 * in, for the no-build audience.
 *
 * These come from @waynestate/wsuheader and @waynestate/wsufooter: the real
 * components wayne.edu renders, consumed as dependencies rather than copied, so
 * they cannot silently go stale the way 1.x's hand-pasted 2017 snapshot did.
 * The version actually bundled is recorded in the banner, so any page can be
 * traced back to a release.
 */
const officialPkg = (name) =>
  JSON.parse(readFileSync(join(ROOT, 'node_modules', name, 'package.json'), 'utf8'))
const officialCss = (name, file) =>
  readFileSync(join(ROOT, 'node_modules', name, 'dist', file), 'utf8')

const headerPkg = officialPkg('@waynestate/wsuheader')
const footerPkg = officialPkg('@waynestate/wsufooter')

// WayneUI is pure Tailwind. If the official components ever start shipping
// Foundation, that is a decision to take deliberately rather than discover.
const officialSheets = [
  officialCss('@waynestate/wsuheader', 'header.css'),
  officialCss('@waynestate/wsufooter', 'footer.css'),
].join('\n')

for (const marker of [/\bfoundation[-.]/i, /zurb/i]) {
  if (marker.test(officialSheets)) {
    throw new Error(
      `The official chrome now carries Zurb Foundation (${marker}). WayneUI is ` +
        `pure Tailwind and does not bundle Foundation: stopping rather than shipping it.`,
    )
  }
}

const adapterBody = readFileSync(join(SRC, 'adapters', 'official.css'), 'utf8')
  // The @import lines are resolved here; everything else is copied verbatim.
  .replace(/^@import\s+"@waynestate\/[^"]+";\s*$/gm, '')

const officialBundle =
  `/*!
 * WayneUI, with the official Wayne State header and footer.
 *
 * Bundles @waynestate/wsuheader ${headerPkg.version} and
 * @waynestate/wsufooter ${footerPkg.version}, unmodified. Use this build for a
 * publicly accessible site; use wayne-ui.css for an internal application, which
 * gets WayneUI's own compact bar instead.
 */
` +
  css +
  `\n\n/* ${'='.repeat(70)}\n   Official Wayne State chrome: VENDORED, UNMODIFIED\n   @waynestate/wsuheader ${headerPkg.version}\n   @waynestate/wsufooter ${footerPkg.version}\n   ${'='.repeat(70)} */\n\n` +
  officialSheets +
  `\n\n/* WayneUI adaptations: additive only, no official identity is altered. */\n` +
  adapterBody

writeFileSync(join(DIST, 'wayne-ui-official.css'), officialBundle)

// The official markup, so a static page can paste it in without cloning a repo.
cpSync(
  join(ROOT, 'node_modules', '@waynestate/wsuheader', 'dist', 'header.html'),
  join(DIST, 'official-header.html'),
)
cpSync(
  join(ROOT, 'node_modules', '@waynestate/wsufooter', 'dist', 'footer.html'),
  join(DIST, 'official-footer.html'),
)

/* ------------------------------------------------------------ 2. assets */

cpSync(join(ROOT, 'assets', 'fonts'), join(DIST, 'fonts'), { recursive: true })
cpSync(join(ROOT, 'assets', 'marks'), join(DIST, 'marks'), { recursive: true })
cpSync(join(SRC, 'theme.js'), join(DIST, 'wayne-ui-theme.js'))

/* ------------------------------------------------------- 3. icon sprite */

/**
 * Lucide, subset to the icons the components actually reference and emitted as
 * a single <symbol> sprite. A name that also exists in assets/icons is drawn
 * here instead; see localIconDir below.
 *
 * WayneUI 1.x shipped Font Awesome 4.7, six font files, about 1.2 MB, to draw
 * a handful of glyphs. A sprite of the icons in use is a couple of kilobytes and
 * inherits currentColor, so icons follow the theme without a second stylesheet.
 */
const ICONS = [
  'menu', 'x', 'search', 'user', 'log-out', 'settings', 'home',
  'chevron-right', 'chevron-left', 'chevron-down', 'chevrons-up-down',
  'sun', 'moon', 'external-link', 'check', 'plus', 'pencil', 'trash-2', 'copy',
  'circle-check', 'circle-alert', 'triangle-alert', 'info', 'download',
  'file-text', 'users', 'calendar', 'bell', 'arrow-up-down', 'loader-circle',
  'book-open', 'graduation-cap', 'building-2', 'clipboard-list',
  'component', 'layout-template', 'palette', 'accessibility',
  'pause', 'play',
]

const lucideDir = join(ROOT, 'node_modules', 'lucide-static', 'icons')

/**
 * Icons drawn here rather than taken from Lucide.
 *
 * One so far, and it needed a reason: `accessibility` is the link to the page
 * that argues this system's accessibility case, and Lucide draws that as a
 * figure in a wheelchair mid push, which is both narrower than the idea and
 * unreadable at the 16px the app bar renders it at. assets/icons/accessibility.svg
 * is the universal access mark instead, and its own comment carries the
 * reasoning and the provenance.
 *
 * A file here wins over the Lucide icon of the same name, so the sprite id and
 * every `<Icon name="...">` already written stay exactly as they were. Comments
 * are stripped: they are for whoever opens the source, and the sprite is
 * redistributed to every consumer.
 */
const localIconDir = join(ROOT, 'assets', 'icons')
const symbols = []
const missing = []

for (const name of ICONS) {
  const local = join(localIconDir, `${name}.svg`)
  const file = existsSync(local) ? local : join(lucideDir, `${name}.svg`)
  if (!existsSync(file)) {
    missing.push(name)
    continue
  }
  const source = readFileSync(file, 'utf8')
  const raw = file === local ? source.replace(/<!--[\s\S]*?-->/g, '') : source
  const inner = raw
    .replace(/<svg[^>]*>/, '')
    .replace('</svg>', '')
    .replace(/\s+/g, ' ')
    .trim()
  /**
   * The search glass is mirrored to match the official Wayne State icon.
   *
   * The official magnifier puts the glass upper-right with the handle running
   * lower-left; Lucide's is the exact mirror. On a public page both icons are
   * visible at once, the wayne.edu search in the masthead and the application
   * search in the bar, and two magnifiers facing opposite ways reads as a
   * mistake. Flipped here, once, so every consumer of the sprite matches.
   */
  const body =
    name === 'search'
      ? `<g transform="translate(24 0) scale(-1 1)">${inner}</g>`
      : inner

  symbols.push(
    `<symbol id="wsu-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" ` +
      `stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</symbol>`,
  )
}

if (missing.length) {
  throw new Error(`Icons missing from lucide-static: ${missing.join(', ')}`)
}

const sprite = `<?xml version="1.0" encoding="UTF-8"?>
<!--
  Icon sprite, subset to the icons WayneUI components reference.
  Use as: <svg class="wsu-icon" aria-hidden="true"><use href="icons.svg#wsu-menu"/></svg>
  An icon that carries meaning on its own needs a name: drop aria-hidden and
  add role="img" with an <title>, or label the control around it.
  Lucide, ISC licensed, except wsu-accessibility, which is the universal access
  mark drawn for WayneUI and carries this package's own MIT license.
  See packages/css/assets/icons/accessibility.svg.

  The root carries width="0" height="0" aria-hidden="true" rather than a
  style attribute. Presentation attributes are not governed by style-src-attr,
  so a page whose Content-Security-Policy has no 'unsafe-inline' for style
  attributes still gets a sprite that occupies no space and is announced to
  nothing, whether this file is fetched and inlined by theme.js or opened
  directly. <use> still resolves against a symbol whose ancestor is sized to
  0x0: it is the <svg> viewport that collapses, not the definitions inside it.
-->
<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true">
${symbols.join('\n')}
</svg>
`
writeFileSync(join(DIST, 'icons.svg'), sprite)

/* ------------------------------------------------------ 4. self-checks */

// The static path is only honest if the bundle is genuinely self-contained.
const external = [...css.matchAll(/url\(\s*['"]?(https?:)?\/\//g)]
if (external.length) {
  throw new Error(
    `wayne-ui.css references ${external.length} external URL(s). The bundle must work offline.`,
  )
}

/**
 * Components and chrome must reference only the semantic layer.
 *
 * Reaching past it to a raw ramp value (--wsu-green-700) is how a design system
 * quietly stops being themeable: the value is correct in light mode, wrong in
 * dark, and invisible to the contrast gate because no semantic token declares
 * it. Checked here rather than left to review.
 */
const PRIMITIVE = /var\(\s*(--wsu-(?:green|gold|neutral|white|black|functional)-?[\w-]*)/g
for (const { file, layer } of PARTS) {
  if (!layer || layer.startsWith('base')) continue
  const body = readFileSync(join(SRC, file), 'utf8')
  const leaks = [...new Set([...body.matchAll(PRIMITIVE)].map((m) => m[1]))]
  if (leaks.length) {
    throw new Error(
      `${file} references primitive token(s) directly: ${leaks.join(', ')}. ` +
        `Components and chrome must use the semantic layer so they theme correctly ` +
        `and are covered by the contrast gate.`,
    )
  }
}

// Every var(--wsu-*) used must be defined by the token layer.
const defined = new Set([...css.matchAll(/^\s*(--wsu-[\w-]+)\s*:/gm)].map((m) => m[1]))
// Set at runtime by theme.js rather than declared in CSS.
defined.add('--wsu-app-bar-height')
const used = new Set([...css.matchAll(/var\(\s*(--wsu-[\w-]+)/g)].map((m) => m[1]))
const undefinedVars = [...used].filter((v) => !defined.has(v)).sort()
if (undefinedVars.length) {
  throw new Error(`Undefined token(s) referenced in CSS: ${undefinedVars.join(', ')}`)
}

/**
 * The bundler entry must declare the layers this bundle does.
 *
 * src/index.css is what `@import "@waynestate/wayne-ui-css"` resolves to, and
 * it is assembled by the consumer's bundler, not by this script. For a release
 * it imported the parts unlayered, so components.css came after chrome.css and
 * `.wsu-btn`'s display beat the chrome's desktop `display: none`: the drawer's
 * close button and the app bar's menu button showed above the breakpoint for
 * every bundler user, and for nobody linking this file. Checked here so the
 * two entries cannot drift apart again without the build saying so.
 */
{
  const entry = readFileSync(join(SRC, 'index.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const declared = entry.match(/@layer\s+([^;{]+);/)?.[1].split(',').map((l) => l.trim())
  const expected = ['base', ...LAYERS.map((l) => `wsu.${l}`)]
  const imports = [...entry.matchAll(/@import\s+"\.\/([\w.-]+)"(?:\s+layer\(([\w.-]+)\))?/g)].map(
    (m) => ({ file: m[1], layer: m[2] ?? null }),
  )
  const problems = []
  if (JSON.stringify(declared) !== JSON.stringify(expected)) {
    problems.push(`declares @layer ${declared?.join(', ') ?? '(none)'}, expected ${expected.join(', ')}`)
  }
  for (const { file, layer, entry: entryLayer } of PARTS) {
    const found = imports.find((i) => i.file === file)
    const want = entryLayer ?? (layer ? `wsu.${layer}` : null)
    if (!found) problems.push(`does not import ${file}`)
    else if (found.layer !== want) problems.push(`imports ${file} into ${found.layer ?? 'no layer'}, expected ${want ?? 'no layer'}`)
  }
  if (problems.length) {
    throw new Error(`src/index.css disagrees with dist/wayne-ui.css: ${problems.join('; ')}.`)
  }
}

const kb = (p) => `${(statSync(p).size / 1024).toFixed(1)} kB`
console.log(
  `css: dist/wayne-ui.css ${kb(join(DIST, 'wayne-ui.css'))}, ` +
    `icons.svg ${kb(join(DIST, 'icons.svg'))} (${symbols.length} icons), ` +
    `theme.js ${kb(join(DIST, 'wayne-ui-theme.js'))}; ` +
    `${defined.size} tokens defined, ${used.size} referenced`,
)
