#!/usr/bin/env node
/**
 * Extract the markup contract from the two canonical templates.
 *
 * apps/examples/static-html/index.html (internal application) and
 * public-app.html (publicly accessible application) are the source of truth for
 * what WayneUI markup looks like. Every other consumer path, Vue components,
 * Blade components, the framework-free PHP helpers, must emit the same class
 * names, the same ARIA and the same data attributes, because that is the only
 * reason the four paths render identically rather than merely similarly.
 *
 * "Must match the templates" is worth nothing if the only thing enforcing it is
 * someone remembering. This turns the templates into contract/markup-contract.json,
 * which the packages test against.
 *
 *   node scripts/extract-contract.mjs            regenerate
 *   node scripts/extract-contract.mjs --check    fail if stale
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const TEMPLATES = {
  internal: 'apps/examples/static-html/index.html',
  public: 'apps/examples/static-html/public-app.html',
}

/** Components whose markup other packages have to reproduce exactly. */
const COMPONENTS = [
  'wsu-shell',
  'wsu-app-bar',
  'wsu-app-bar__search',
  'wsu-masthead',
  'wsu-env-ribbon',
  'wsu-sidebar',
  'wsu-breadcrumbs',
  'wsu-page-header',
  'wsu-footer',
  'wsu-university-footer',
  'wsu-skip-link',
  'wsu-table',
  'wsu-card',
  'wsu-alert',
  'wsu-badge',
  'wsu-status-dot',
  'wsu-kbd',
  'wsu-divider',
  'wsu-progress',
  'wsu-loading',
  'wsu-avatar',
  'wsu-timeline',
  'wsu-timeline__item',
  'wsu-timeline__time',
  'wsu-accordion',
  'wsu-accordion__item',
  'wsu-accordion__summary',
  'wsu-chat',
  'wsu-chat__message',
  'wsu-chat__time',
  'wsu-codeblock',
  'wsu-codeblock__copy',
  'wsu-codeblock__copy-state',
  'wsu-codeblock__status',
  'wsu-codeblock__pre',
  'wsu-codeblock__code',
  'wsu-browser',
  'wsu-window',
  'wsu-window__title',
  'wsu-phone',
  'wsu-terminal',
  'wsu-terminal__line',
  'wsu-tabs',
  'wsu-tabs__list',
  'wsu-tabs__tab',
  'wsu-tabs__panel',
  'wsu-carousel',
  'wsu-carousel__slide',
  'wsu-carousel__dots',
  'wsu-carousel__tab',
  'wsu-carousel__prev',
  'wsu-carousel__next',
  'wsu-field',
  'wsu-stat',
  'wsu-pagination',
  'wsu-empty',
  'wsu-countdown',
  'wsu-countdown__value',
  'wsu-countdown__pause',
  'wsu-rotator',
  'wsu-rotator__item',
  'wsu-rotator__pause',
]

/**
 * Accessibility attributes that must survive into every other path.
 *
 * These are the ones a reimplementation quietly drops: the markup still looks
 * right and the component is still broken for anyone not using a mouse.
 */
const REQUIRED_A11Y = [
  'aria-current',
  'aria-label',
  'aria-labelledby',
  'aria-describedby',
  'aria-hidden',
  'aria-invalid',
  'aria-expanded',
  'aria-selected',
  'aria-controls',
  'aria-live',
  'role',
  'scope',
  'tabindex',
  'hidden',
  'autofocus',
]

const classesIn = (html) =>
  [...html.matchAll(/class="([^"]*)"/g)]
    .flatMap((m) => m[1].split(/\s+/))
    .filter((c) => c.startsWith('wsu-'))

const dataAttrsIn = (html) =>
  [...new Set([...html.matchAll(/(data-wsu-[\w-]+)/g)].map((m) => m[1]))].sort()

/**
 * Every element carrying one of the component classes, with its attributes.
 *
 * The attribute check anchors on whitespace rather than \b: bare `hidden`
 * shares a word boundary with the tail of `aria-hidden`, both sides of the
 * hyphen, so \bhidden\b matched an aria-hidden element that carried no real
 * `hidden` attribute at all. A component with only one element and no other
 * source of a genuine `hidden` had nothing to mask it with, which is how a
 * single-purpose component (wsu-kbd) is what exposed it.
 */
function elementsFor(html, componentClass) {
  const pattern = new RegExp(`<([a-z0-9]+)([^>]*\\bclass="[^"]*\\b${componentClass}\\b[^"]*"[^>]*)>`, 'gi')
  return [...html.matchAll(pattern)].map(([, tag, attrs]) => {
    const present = REQUIRED_A11Y.filter((a) => new RegExp(`(?:^|\\s)${a}(?:=|\\s|$)`).test(attrs))
    return { tag: tag.toLowerCase(), a11y: present.sort() }
  })
}

const contract = { $generated: 'scripts/extract-contract.mjs', templates: {} }

for (const [name, path] of Object.entries(TEMPLATES)) {
  const html = readFileSync(join(ROOT, path), 'utf8')

  const components = {}
  for (const c of COMPONENTS) {
    const els = elementsFor(html, c)
    if (!els.length) continue
    components[c] = {
      // The tag matters: a <nav> that becomes a <div> loses its landmark.
      tags: [...new Set(els.map((e) => e.tag))].sort(),
      a11y: [...new Set(els.flatMap((e) => e.a11y))].sort(),
      count: els.length,
    }
  }

  contract.templates[name] = {
    source: path,
    classes: [...new Set(classesIn(html))].sort(),
    dataAttributes: dataAttrsIn(html),
    components,
    landmarks: {
      // A shell without these is not navigable, whatever it looks like.
      skipLink: /class="[^"]*wsu-skip-link/.test(html),
      main: /<main[^>]*id="main"/.test(html),
      mainFocusable: /<main[^>]*tabindex="-1"/.test(html),
      lang: /<html[^>]*\blang="/.test(html),
      navLabelled: [...html.matchAll(/<nav\b([^>]*)>/g)].every((m) =>
        /aria-label(ledby)?=/.test(m[1]),
      ),
    },
  }
}

/* Facts about the two templates that encode decisions, not incidental markup. */
contract.decisions = {
  internal: {
    chrome: 'wsu-app-bar--compact',
    hasOfficialMasthead: /class="wsuheader"/.test(
      readFileSync(join(ROOT, TEMPLATES.internal), 'utf8'),
    ),
    search: 'inline field in the bar, collapsing to a row below the medium breakpoint',
  },
  public: {
    chrome: 'official @waynestate/wsuheader and @waynestate/wsufooter',
    hasOfficialMasthead: /class="wsuheader"/.test(
      readFileSync(join(ROOT, TEMPLATES.public), 'utf8'),
    ),
    search: 'wsu-app-bar__search--expandable, because the masthead already has a wayne.edu field',
  },
  note:
    'Both are APPLICATION templates. The difference is who can reach them, and ' +
    'therefore how much university identity they carry, not what they are for.',
}

const OUT = join(ROOT, 'contract', 'markup-contract.json')
const next = JSON.stringify(contract, null, 2) + '\n'

if (process.argv.includes('--check')) {
  if (!existsSync(OUT) || readFileSync(OUT, 'utf8') !== next) {
    throw new Error(
      'contract/markup-contract.json is out of date with the templates.\n' +
        'Run: node scripts/extract-contract.mjs\n' +
        'If a template changed on purpose, the other consumer paths need the same change.',
    )
  }
  console.log('contract: up to date')
} else {
  mkdirSync(dirname(OUT), { recursive: true })
  writeFileSync(OUT, next)
  const t = contract.templates
  console.log(
    `contract: ${Object.keys(t).length} templates -> contract/markup-contract.json ` +
      `(${t.internal.classes.length} classes internal, ${t.public.classes.length} public, ` +
      `${Object.keys(t.internal.components).length}/${Object.keys(t.public.components).length} components)`,
  )
}
