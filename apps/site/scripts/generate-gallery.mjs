#!/usr/bin/env node
/**
 * The component gallery, generated rather than written down.
 *
 * There is one authored string per component per path, in
 * src/gallery/examples.mjs, and everything else on the gallery page is derived
 * from the packages themselves:
 *
 *   HTML tab    the Vue sample, compiled against the real
 *               @waynestate/wayne-ui-vue build and server-rendered here.
 *   Vue tab     that same sample. The browser mounts it too, so the live
 *               component and both tabs are one thing seen three ways.
 *   Blade tab   the Blade sample, rendered by a real Blade compiler in
 *               scripts/render-blade.php.
 *
 * Three gates run before anything is written. Each one exists because the
 * failure it catches is invisible in a screenshot:
 *
 *   1. Unknown classes. Every wsu-* class either path emits must appear in
 *      contract/markup-contract.json or in packages/css/dist/wayne-ui.css.
 *      A class nothing defines is a sample that renders unstyled somewhere.
 *
 *   2. Path divergence. The set of wsu-* classes the Blade render emits must
 *      equal the set the Vue render emits. This is the check that catches a
 *      component quietly losing an attribute or a modifier on one path only,
 *      which is the defect the markup contract exists for (ADR-0006). Entries
 *      that legitimately differ set bladeCompare: false and say why in
 *      bladeNote; the note is rendered on the page, so an exemption is visible
 *      to a reader rather than buried here.
 *
 *   3. Broken samples. A Vue sample that fails to compile or a Blade sample
 *      that throws stops the build. A gallery that silently drops the entry it
 *      could not render is a gallery that looks complete.
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { compileTemplate } from 'vue/compiler-sfc'
import { createHighlighter } from 'shiki'

import { EXAMPLES, GROUPS, isMounted } from '../src/gallery/examples.mjs'
import { PATHS } from '../src/lib/site.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const APP = join(HERE, '..')
const ROOT = join(APP, '..', '..')

const contract = JSON.parse(readFileSync(join(ROOT, 'contract', 'markup-contract.json'), 'utf8'))
const stylesheet = readFileSync(join(ROOT, 'packages', 'css', 'dist', 'wayne-ui.css'), 'utf8')

const library = await import('@waynestate/wayne-ui-vue')

/* ============================================================ known classes */

/**
 * Everything a sample is allowed to say.
 *
 * The contract is the authority on what the templates use. The stylesheet is
 * wider, because a component can offer a modifier no template happens to
 * exercise, and refusing those would push the gallery towards only showing
 * what the two example pages already show.
 */
const fromContract = new Set(Object.values(contract.templates).flatMap((t) => t.classes))
const fromStylesheet = new Set(
  [...stylesheet.matchAll(/\.(wsu-[a-z0-9_-]+)/g)].map((match) => match[1]),
)
const known = new Set([...fromContract, ...fromStylesheet])

/**
 * Classes the components emit that wayne-ui.css has no rule for.
 *
 * A block wrapper that carries no visual treatment of its own, so nothing
 * renders wrong today. It is listed here rather than waved through, because
 * the difference between "a hook we chose not to style" and "a rule somebody
 * deleted" is not visible from the markup, and the gallery page prints this
 * list so a reader can see which it is.
 *
 * A consumer writing `.some-unstyled-hook { ... }` in their own stylesheet gets
 * no design system behavior underneath it. That is worth knowing.
 *
 * The tab set wrapper used to be here and has earned a rule of its own, which
 * is why the check below refuses a stale entry rather than ignoring one. An
 * entry that stops being true is the same shape as a deleted rule, and this
 * list only means anything if it is made to keep up.
 */
const UNSTYLED_HOOKS = new Map([
  // Empty, and correctly so. `wsu-dialog__title` lived here until 2.0.5. It was
  // never a hook anybody chose, it was a leftover that Blade and raw PHP
  // emitted and Vue and both static templates did not, with no rule behind it
  // on any path. Removing it from the two that emitted it made the four paths
  // agree, which is worth more than documenting the disagreement.
  //
  // The stale check below still runs against an empty map, so the moment a real
  // unstyled hook appears it has to be justified here or the build fails.
])

const classesIn = (html) => {
  const found = new Set()
  for (const [, list] of html.matchAll(/\sclass="([^"]*)"/g)) {
    for (const name of list.trim().split(/\s+/)) {
      if (name.startsWith('wsu-')) found.add(name)
    }
  }
  return found
}

const dataAttributesIn = (html) =>
  new Set([...html.matchAll(/\s(data-wsu-[a-z-]+)/g)].map((match) => match[1]))

/* ================================================================= Vue side */

/**
 * The component set the samples are compiled against.
 *
 * Everything exported with a capitalized name and a render function. Taken
 * from the package's own exports rather than listed here, so a component added
 * to the library is usable in a sample immediately and a component removed
 * from it breaks the sample that used it.
 */
const components = Object.fromEntries(
  Object.entries(library).filter(
    ([name, value]) =>
      /^[A-Z]/.test(name) && value && (typeof value === 'object' || typeof value === 'function'),
  ),
)

/**
 * Strip Vue's SSR anchors.
 *
 * `<!---->` and `<!--[--> ... <!--]-->` are hydration bookkeeping, not markup.
 * Leaving them in would put comments in the HTML tab that a consumer writing
 * the same page by hand would never type, and the class comparison below would
 * still work either way.
 */
const stripSsrAnchors = (html) =>
  html.replaceAll('<!--[-->', '').replaceAll('<!--]-->', '').replaceAll('<!---->', '')

const VOID_ELEMENTS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr',
])

/**
 * Re-indent a single-line render into something a person can read.
 *
 * Deliberately naive: it only ever adds whitespace between tags, and it leaves
 * text runs alone. Anything cleverer risks changing what the markup means,
 * and the HTML tab is meant to be copy-and-paste correct.
 */
function formatHtml(html) {
  const tokens = html.replace(/>\s*</g, '><').split(/(<[^>]+>)/).filter((part) => part !== '')
  const out = []
  let depth = 0

  for (const token of tokens) {
    if (!token.startsWith('<')) {
      const text = token.trim()
      if (text) out.push('  '.repeat(depth) + text)
      continue
    }

    const name = token.match(/^<\/?([a-zA-Z][a-zA-Z0-9-]*)/)?.[1]?.toLowerCase()
    const closing = token.startsWith('</')
    const selfClosing = token.endsWith('/>') || (name && VOID_ELEMENTS.has(name))

    if (closing) depth = Math.max(0, depth - 1)
    out.push('  '.repeat(depth) + token)
    if (!closing && !selfClosing && !token.startsWith('<!')) depth += 1
  }

  // An element with nothing inside it reads better on one line than as two,
  // which matters most for <use href="...
  return out
    .join('\n')
    .replace(/^(\s*)(<([a-zA-Z][\w-]*)\b[^>]*>)\n\s*(<\/\3>)$/gm, '$1$2$4')
}

/**
 * Attributes Vue's SSR writes bare because their bound value is an empty
 * string. `<input placeholder>` is valid and means placeholder="", but it is
 * noise in a sample nobody would type, and it is not a difference between the
 * two paths, so it does not affect the class comparison either way.
 */
const dropEmptyBareAttributes = (html) => html.replace(/ (placeholder|value)(?=[ >])/g, '')

async function renderVue(example) {
  const app = createSSRApp({
    template: `<div>${example.vue}</div>`,
    components,
    data: () => ({ ...(example.data ?? {}) }),
    methods: {
      // Toast is the one sample whose point is a side effect. It is given a
      // real method rather than an inline handler so the sample reads the way
      // an application would write it.
      notify() {},
    },
  })

  // Samples are checked by the gates below; a compile-time hint about a
  // missing prop would just add noise to a passing build.
  app.config.warnHandler = () => {}

  const wrapped = await renderToString(app)
  // Unwrap the div the template above added to allow multiple roots.
  const inner = wrapped.replace(/^<div[^>]*>/, '').replace(/<\/div>$/, '')
  return formatHtml(dropEmptyBareAttributes(stripSsrAnchors(inner)))
}

const vueHtml = {}
const vueErrors = []

for (const example of EXAMPLES) {
  try {
    vueHtml[example.slug] = await renderVue(example)
  } catch (error) {
    vueErrors.push(`${example.slug}: ${error.message}`)
  }
}

if (vueErrors.length) {
  throw new Error(`Vue samples that would not render:\n  ${vueErrors.join('\n  ')}`)
}

/* =============================================================== Blade side */

const bladeSamples = EXAMPLES.filter((example) => example.blade).map((example) => ({
  slug: example.slug,
  blade: example.blade,
  data: example.bladeData ?? example.data ?? {},
}))

let bladeResult = { rendered: {}, errors: {} }

if (bladeSamples.length) {
  const stdout = execFileSync('php', [join(HERE, 'render-blade.php')], {
    input: JSON.stringify({ samples: bladeSamples }),
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  })
  bladeResult = JSON.parse(stdout)
}

if (Object.keys(bladeResult.errors).length) {
  const lines = Object.entries(bladeResult.errors).map(([slug, message]) => `${slug}: ${message}`)
  throw new Error(`Blade samples that would not render:\n  ${lines.join('\n  ')}`)
}

/**
 * Blade's @if inside a tag necessarily leaves the surrounding whitespace
 * behind, so the raw render has runs of blank lines and trailing space before
 * a closing bracket. This is the same normalisation php/tests/TestCase.php
 * applies before asserting on markup.
 */
const tidyBlade = (html) =>
  formatHtml(
    html
      .replace(/\s+/g, ' ')
      .replace(/\s+>/g, '>')
      .replace(/\s+\/>/g, ' />')
      // Asset::url() resolves against the booted application's APP_URL, which
      // here is Testbench's http://localhost. The path after it is the real
      // one, published by `php artisan wayne-ui:install`, so only the origin
      // is dropped.
      .replaceAll('http://localhost/', '/')
      .trim(),
  )

/* ==================================================================== gates */

const unknown = []
const divergent = []
const unstyled = new Set()

for (const example of EXAMPLES) {
  const vue = vueHtml[example.slug]
  const blade = bladeResult.rendered[example.slug]

  const vueClasses = classesIn(vue)
  const bladeClasses = blade ? classesIn(blade) : new Set()

  for (const name of new Set([...vueClasses, ...bladeClasses])) {
    if (known.has(name)) continue
    if (UNSTYLED_HOOKS.has(name)) {
      unstyled.add(name)
      continue
    }
    unknown.push(`${example.slug}: ${name}`)
  }

  if (example.contract && !known.has(example.contract)) {
    unknown.push(`${example.slug}: declared contract class ${example.contract}`)
  }

  // The divergence gate. Skipped where the entry says so out loud, either
  // because the two paths were handed different inputs (bladeCompare: false)
  // or because they genuinely disagree and the disagreement is published on
  // the page (divergence).
  if (blade && example.bladeCompare !== false && !example.divergence) {
    const onlyVue = [...vueClasses].filter((name) => !bladeClasses.has(name))
    const onlyBlade = [...bladeClasses].filter((name) => !vueClasses.has(name))
    if (onlyVue.length || onlyBlade.length) {
      divergent.push(
        `${example.slug}: Vue only [${onlyVue.join(', ')}], Blade only [${onlyBlade.join(', ')}]`,
      )
    }
  }
}

if (unknown.length) {
  throw new Error(
    'A sample emits a class that neither the markup contract nor wayne-ui.css defines:\n  ' +
      unknown.join('\n  '),
  )
}

/**
 * The allowlist has to stay honest in the other direction too. A hook that
 * gains a rule, or stops being emitted, should not keep claiming an exemption.
 */
const staleHooks = [...UNSTYLED_HOOKS.keys()].filter(
  (name) => known.has(name) || !unstyled.has(name),
)
if (staleHooks.length) {
  throw new Error(
    'UNSTYLED_HOOKS lists a class that is now styled, or that no sample emits any more. ' +
      `Remove it:\n  ${staleHooks.join('\n  ')}`,
  )
}

if (divergent.length) {
  throw new Error(
    'The Blade and Vue paths render different classes for the same component. ' +
      'This is the drift the markup contract exists to catch. Fix the component, ' +
      'or set bladeCompare: false with a bladeNote saying why they differ:\n  ' +
      divergent.join('\n  '),
  )
}

/* ================================================================ highlight */

const highlighter = await createHighlighter({
  themes: ['github-light-high-contrast', 'github-dark-high-contrast'],
  langs: ['html', 'blade', 'vue', 'php'],
})

/**
 * Highlighted at build time, both themes at once, as CSS variables.
 *
 * `defaultColor: false` makes Shiki emit `--wsu-shiki-light` and
 * `--wsu-shiki-dark` on every span instead of a color, and the site's own
 * stylesheet picks between them. That means the theme toggle recolors code
 * with no JavaScript and no second render, and it is the reason the pages
 * ship as plain HTML rather than shipping a highlighter.
 */
const highlight = (code, lang) =>
  highlighter.codeToHtml(code, {
    lang,
    themes: { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' },
    defaultColor: false,
    cssVariablePrefix: '--wsu-shiki-',
  })

/* =================================================================== output */

const entries = EXAMPLES.map((example) => {
  const html = vueHtml[example.slug]
  const blade = bladeResult.rendered[example.slug]
    ? tidyBlade(bladeResult.rendered[example.slug])
    : null

  return {
    slug: example.slug,
    name: example.name,
    group: example.group,
    summary: example.summary,
    contract: example.contract ?? null,
    a11y: example.a11y ?? [],
    preview: example.preview ?? 'inline',
    previewNote: example.previewNote ?? null,
    bladeNote: example.bladeNote ?? null,
    divergence: example.divergence ?? null,
    bladeCompared: Boolean(blade) && example.bladeCompare !== false && !example.divergence,
    inContract: fromContract.has(example.contract),
    // The state the sample needs, carried through so the browser mounts the
    // same template with the same values the server render used. Everything
    // here is plain JSON on purpose; a sample that needed a function would be
    // a sample the two renders could disagree about.
    data: example.data ?? {},
    classes: [...classesIn(html)].sort(),
    dataAttributes: [...dataAttributesIn(html)].sort(),
    source: {
      html,
      blade,
      vue: example.vue,
    },
    highlighted: {
      html: highlight(html, 'html'),
      blade: blade ? highlight(blade, 'blade') : null,
      vue: highlight(example.vue, 'vue'),
    },
  }
})

const compared = entries.filter((entry) => entry.bladeCompared).length
const data = {
  $generated:
    'apps/site/scripts/generate-gallery.mjs. HTML is server-rendered from @waynestate/wayne-ui-vue; Blade is rendered by a real Blade compiler.',
  counts: {
    components: entries.length,
    groups: GROUPS.length,
    withBlade: entries.filter((entry) => entry.source.blade).length,
    classCompared: compared,
    divergent: entries.filter((entry) => entry.divergence).length,
    classesKnown: known.size,
    classesInContract: fromContract.size,
  },
  groups: GROUPS,
  entries,
  unstyledHooks: [...unstyled].sort().map((name) => ({ name, why: UNSTYLED_HOOKS.get(name) })),
}

const out = join(APP, 'src', 'generated')
mkdirSync(out, { recursive: true })
writeFileSync(join(out, 'gallery.json'), `${JSON.stringify(data)}\n`)

/* ================================================ compiled preview render */

/**
 * The samples, compiled to render functions here rather than in the browser.
 *
 * The gallery mounts each sample so the component on the page is the component
 * and not a picture of one. Doing that with Vue's runtime compiler means
 * calling `new Function` on a template string, which a Content-Security-Policy
 * without `unsafe-eval` blocks outright. The deployed site sets exactly that
 * policy (see the .htaccess in scripts/pack-citadel.mjs), and the whole
 * gallery was blank inside the container until this existed.
 *
 * Compiling here keeps the guarantee that made the runtime compiler
 * attractive: this is the same string the SSR render above used and the same
 * string the Vue tab shows, so the three cannot disagree. It also takes the
 * compiler out of the bundle, which is about 14 kB gzipped that every page was
 * paying for.
 */
const previewDir = join(APP, 'src', 'generated', 'previews')
rmSync(previewDir, { recursive: true, force: true })
mkdirSync(previewDir, { recursive: true })

const compiled = []
const compileErrors = []

for (const example of EXAMPLES) {
  // isMounted is the single answer to "does the page render this live?", shared
  // with LivePreview.vue so the two cannot decide differently. A frame preview
  // renders the generated HTML in its own document and a none preview renders
  // nothing, so compiling either would be dead code in the bundle.
  if (!isMounted(example)) continue

  const result = compileTemplate({
    source: `<div class="site-preview-root">${example.vue}</div>`,
    // Not the component's own name: compileTemplate treats a template whose
    // filename matches a tag inside it as a possible self-reference.
    filename: `preview-${example.slug}.vue`,
    id: example.slug,
  })

  if (result.errors.length) {
    compileErrors.push(`${example.slug}: ${result.errors.map(String).join('; ')}`)
    continue
  }

  writeFileSync(
    join(previewDir, `${example.slug}.js`),
    `/* Generated by apps/site/scripts/generate-gallery.mjs from the ${example.name} sample\n` +
      `   in src/gallery/examples.mjs. Do not edit. */\n${result.code}`,
  )
  compiled.push(example.slug)
}

if (compileErrors.length) {
  throw new Error(`Samples that would not compile to a render function:\n  ${compileErrors.join('\n  ')}`)
}

const ident = (slug) => `render_${slug.replace(/-/g, '_')}`
writeFileSync(
  join(previewDir, 'index.js'),
  `/* Generated by apps/site/scripts/generate-gallery.mjs. Do not edit. */\n` +
    compiled.map((slug) => `import { render as ${ident(slug)} } from './${slug}.js'`).join('\n') +
    `\n\n/** slug -> render function, for the components the gallery mounts. */\n` +
    `export const previews = {\n` +
    compiled.map((slug) => `  '${slug}': ${ident(slug)},`).join('\n') +
    `\n}\n`,
)

/**
 * The counts on their own.
 *
 * The landing page and the template gallery quote a couple of these figures
 * and have no use for a megabyte of highlighted markup. Importing the full
 * file for a number would put the entire gallery in the shared chunk that
 * every page loads.
 */
writeFileSync(
  join(out, 'gallery-summary.json'),
  `${JSON.stringify({ counts: data.counts }, null, 2)}\n`,
)

/**
 * The four snippets on the landing page, highlighted by the same pass.
 *
 * They are not component samples, so they are not gated the way the gallery
 * is. They are highlighted here rather than in the browser so the landing page
 * ships no highlighter at all.
 */
writeFileSync(
  join(out, 'paths.json'),
  `${JSON.stringify(
    Object.fromEntries(PATHS.map((path) => [path.id, highlight(path.code, path.lang)])),
    null,
    2,
  )}\n`,
)

console.log(
  `site: gallery from ${entries.length} components. ` +
    `${data.counts.withBlade} rendered on both paths, ${compared} class-compared, ` +
    `${compiled.length} compiled to render functions, ` +
    `0 unknown classes against ${known.size} defined.`,
)
