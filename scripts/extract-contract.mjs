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
  'wsu-icon',
  'wsu-btn',
  'wsu-select',
  'wsu-checkbox',
  'wsu-radio',
  'wsu-dialog',
  'wsu-toasts',
  'wsu-toast',
  'wsu-skeleton',
  'wsu-error-summary',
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
  'wsu-carousel__status',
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

/**
 * Attributes whose entire purpose is to point at something, and the rule for
 * comparing each one across paths.
 *
 * href and src point at three different kinds of thing, and each kind gets a
 * different comparison:
 *   - an in-document fragment ("#main"): the reference must resolve, and to
 *     an element of the same tag, but the id string itself is allowed to
 *     differ between renders, so only the resolved tag is compared, never
 *     the literal id;
 *   - a value with a URI scheme (an absolute URL, mailto:, tel:): the whole
 *     point of the value is the destination, so it is compared exactly;
 *   - anything else, an in-app route, a relative asset path, a query
 *     string, or the bare "#" this project's fixtures use as a placeholder
 *     link: the target is legitimately different per application, so only
 *     presence of a non-empty value is compared, not the string itself.
 *
 * for, aria-controls, aria-describedby, aria-labelledby and headers are
 * always references to an id in the same document, HTML defines all five as
 * ID or IDREFS, so they are always compared the first way.
 *
 * This is what closes the defect six components shipped with in one day:
 * `HandleWayneUi` emitting `url` where the Vue chrome read `href` produced an
 * anchor with the attribute missing or empty, which the contract's existing
 * tag-and-ARIA-name check could not see because it never looked at a value.
 */
const POINTING_ATTRS = ['href', 'src', 'for', 'aria-controls', 'aria-describedby', 'aria-labelledby', 'headers']
const ID_REF_ATTRS = new Set(['for', 'aria-controls', 'aria-describedby', 'aria-labelledby', 'headers'])
const VOID_ELEMENTS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
])

function attrValue(attrs, name) {
  const m = attrs.match(new RegExp(`\\b${name}="([^"]*)"`))
  return m ? m[1].trim() : null
}

/** Classifies one pointing-attribute value per the rule above. `null` for an empty value: present-but-empty is the defect, not a fact to compare. */
function classifyPointer(attr, value) {
  if (!value) return null
  if (ID_REF_ATTRS.has(attr)) return { kind: 'ref', ids: value.split(/\s+/).filter(Boolean) }
  if (value.startsWith('#')) {
    if (value.length === 1) return { kind: 'route' }
    return { kind: 'ref', ids: [value.slice(1)] }
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return { kind: 'external', value }
  return { kind: 'route' }
}

/** Every id in the document, mapped to the tag name that declares it. */
function idTagsIn(html) {
  const map = new Map()
  for (const m of html.matchAll(/<([a-z0-9]+)\b[^>]*\bid="([^"]+)"/gi)) {
    map.set(m[2], m[1].toLowerCase())
  }
  return map
}

/**
 * The pointing-attribute facts for every component class, attributed to the
 * nearest enclosing element that carries one of COMPONENTS' classes,
 * including itself.
 *
 * A plain footer link (`<a href="https://wayne.edu/">`, no class of its own)
 * belongs to `wsu-footer` because that is its nearest classed ancestor. A
 * `wsu-tabs__tab` belongs to itself, not to the `wsu-tabs` around it, because
 * it carries a COMPONENTS class directly. That "nearest, including self" rule
 * is what lets `wsu-shell`, which wraps the entire application, come out with
 * none of its own: every pointing attribute inside it belongs to something
 * more specific than the shell.
 */
function extractLinks(html) {
  const idTags = idTagsIn(html)
  const componentSet = new Set(COMPONENTS)
  const tagRe = /<(\/?)([a-zA-Z][\w-]*)((?:\s[^<>]*)?)\/?>/g
  const stack = [null]
  const links = {}

  const record = (owner, attr, rawValue) => {
    if (!owner) return
    const c = classifyPointer(attr, rawValue)
    if (!c) return
    links[owner] ??= {}
    links[owner][attr] ??= { external: new Set(), route: false, ref: new Set(), refBroken: false }
    const entry = links[owner][attr]
    if (c.kind === 'external') entry.external.add(c.value)
    else if (c.kind === 'route') entry.route = true
    else {
      for (const id of c.ids) {
        const tag = idTags.get(id)
        if (tag) entry.ref.add(tag)
        else entry.refBroken = true
      }
    }
  }

  let match
  while ((match = tagRe.exec(html))) {
    const [full, closing, tagRaw, attrs] = match
    const tag = tagRaw.toLowerCase()

    if (closing) {
      if (stack.length > 1) stack.pop()
      continue
    }

    const classAttr = attrValue(attrs, 'class') ?? ''
    const selfOwner = classAttr.split(/\s+/).find((c) => componentSet.has(c)) ?? null
    const owner = selfOwner ?? stack[stack.length - 1]

    for (const attr of POINTING_ATTRS) {
      const value = attrValue(attrs, attr)
      if (value !== null) record(owner, attr, value)
    }

    const selfClosing = full.endsWith('/>') || VOID_ELEMENTS.has(tag)
    if (!selfClosing) stack.push(owner)
  }

  const out = {}
  for (const [owner, attrs] of Object.entries(links)) {
    out[owner] = {}
    for (const [attr, entry] of Object.entries(attrs)) {
      const rec = {}
      if (entry.external.size) rec.external = [...entry.external].sort()
      if (entry.route) rec.route = true
      if (entry.ref.size) rec.ref = [...entry.ref].sort()
      if (entry.refBroken) rec.refBroken = true
      out[owner][attr] = rec
    }
  }
  return out
}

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

  const links = extractLinks(html)
  for (const [owner, data] of Object.entries(links)) {
    if (components[owner]) components[owner].links = data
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
  /*
   * Recorded here rather than read from a template, because neither template
   * puts an icon on an app bar item: the fact exists only in the paths that
   * render items from data. Each path's tests assert its rendered output
   * against this value, and PATH_SOURCES below holds its source to it, so this
   * check fails on its own when one path drifts.
   */
  appBarItemIcon: {
    class: 'wsu-app-bar__item-icon',
    markup: '<svg class="wsu-icon wsu-app-bar__item-icon" aria-hidden="true"><use href=".../icons.svg#wsu-NAME"/></svg>',
    why:
      'The class sizes the glyph to its label (1.15em) and sets its resting ' +
      'strength. Without it a bare wsu-icon renders larger and at full ' +
      'strength, so an item icon looked different depending on which path drew it.',
  },
}

/**
 * Where each path renders an app bar item's icon, and what the call must carry.
 *
 * A source probe rather than a render, because this script runs with Node alone
 * (the lint:contract job has no PHP) and the rendered output is already held to
 * the same value by each path's own tests (packages/vue/test/chrome.test.js,
 * php/tests/Feature/BladeComponentsTest.php, php/tests/StandaloneTest.php).
 * This is the one place that sees them all at once.
 *
 * A probe that stops matching is a failure too, not a skip: it means the line
 * moved or was rewritten, and the class may have gone with it.
 */
const PATH_SOURCES = [
  {
    path: 'packages/vue/src/components/AppBar.vue',
    find: /<Icon\b[^>]*:name="item\.icon"[^>]*\/>/,
  },
  {
    path: 'php/resources/views/components/app-bar.blade.php',
    find: /<x-wsu::icon\b[^>]*:name="\$wsuItem\['icon'\]"[^>]*\/>/,
  },
  {
    // `echo` keeps this on wsu_app_bar(): the sidebar concatenates its icon
    // and takes no item class on any path.
    path: 'php/standalone/wayne-ui.php',
    find: /echo wsu_icon\(\(string\) \$item\['icon'\][^;]*;/,
  },
]

const itemIconClass = contract.decisions.appBarItemIcon.class
const drift = []
for (const { path, find } of PATH_SOURCES) {
  const source = readFileSync(join(ROOT, path), 'utf8')
  const call = source.match(find)
  if (!call) {
    drift.push(
      `${path}: could not find where it renders an app bar item's icon. ` +
        'If that line moved or was rewritten, update PATH_SOURCES in scripts/extract-contract.mjs.',
    )
  } else if (!new RegExp(`\\b${itemIconClass}\\b`).test(call[0])) {
    drift.push(`${path}: the app bar item icon is missing ${itemIconClass}:\n    ${call[0]}`)
  }
}
if (drift.length) {
  throw new Error(
    'An app bar item icon has drifted between the consumer paths.\n  ' +
      drift.join('\n  ') +
      `\nEvery path adds ${itemIconClass} to the glyph, so every path renders it at the same size and strength.`,
  )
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
