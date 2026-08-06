/**
 * The markup contract, checked against the two Inertia pages.
 *
 * apps/examples/static-html/index.html and public-app.html are the source of
 * truth for what WayneUI markup looks like, and scripts/extract-contract.mjs
 * turns them into contract/markup-contract.json. This file is the Inertia
 * application's half of what php/tests/Feature/MarkupContractTest.php does for
 * Blade: same JSON, same four assertions, same direction.
 *
 * WHY the check is here rather than in a Laravel feature test: an Inertia
 * response body is `<div id="app" data-page="...">` and nothing else. The markup
 * this application ships is produced by Vue in the browser, so the only place it
 * can be inspected without an SSR process or a real browser is where Vue runs.
 * tests/Feature/InertiaPropsTest.php covers the other half: that the server
 * hands these components the props they render from.
 *
 * The direction is one way. If something here fails, the page is wrong; the
 * template is not adjusted to match it.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import Registration from '../../resources/js/Pages/Registration.vue'
import Catalog from '../../resources/js/Pages/Catalog.vue'
import { catalogProps, registrationProps } from './props.js'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..', '..', '..', '..', '..')

const contract = JSON.parse(readFileSync(join(ROOT, 'contract', 'markup-contract.json'), 'utf8'))

const A11Y = [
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

function render(component, props) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  return mount(component, { props, attachTo: host }).element.parentElement
}

const PAGES = {
  internal: () => render(Registration, registrationProps),
  public: () => render(Catalog, catalogProps),
}

function classesIn(root) {
  const found = new Set()
  for (const node of [root, ...root.querySelectorAll('*')]) {
    for (const name of node.classList ?? []) {
      if (name.startsWith('wsu-')) found.add(name)
    }
  }
  return found
}

function dataAttributesIn(root) {
  const found = new Set()
  for (const node of [root, ...root.querySelectorAll('*')]) {
    for (const attribute of node.attributes ?? []) {
      if (attribute.name.startsWith('data-wsu-')) found.add(attribute.name)
    }
  }
  return found
}

/**
 * The same shape the extractor records for a component class.
 *
 * The extractor matches on a word boundary, so `wsu-app-bar__search` also picks
 * up `-field`, `-row`, `-toggle` and `-hint`: the whole search control rather
 * than only its form. Matching that here is what makes the two comparable.
 */
/**
 * Attributes whose entire purpose is to point at something. Mirrors
 * POINTING_ATTRS/classifyPointer/extractLinks in scripts/extract-contract.mjs;
 * see that file's comment for the rule this applies (external URLs compared
 * exactly, id references compared by the kind of element they resolve to,
 * everything else only for presence).
 */
const POINTING_ATTRS = ['href', 'src', 'for', 'aria-controls', 'aria-describedby', 'aria-labelledby', 'headers']
const ID_REF_ATTRS = new Set(['for', 'aria-controls', 'aria-describedby', 'aria-labelledby', 'headers'])

function classifyPointer(attr, rawValue) {
  const value = rawValue.trim()
  if (!value) return null
  if (ID_REF_ATTRS.has(attr)) return { kind: 'ref', ids: value.split(/\s+/).filter(Boolean) }
  if (value.startsWith('#')) {
    if (value.length === 1) return { kind: 'route' }
    return { kind: 'ref', ids: [value.slice(1)] }
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return { kind: 'external', value }
  return { kind: 'route' }
}

/**
 * The pointing-attribute facts for every component class, attributed to the
 * nearest enclosing element carrying one of the contract's classes,
 * including itself. Mirrors extractLinks() in scripts/extract-contract.mjs;
 * a real DOM makes the walk and the id lookup direct instead of a hand-rolled
 * tag scanner.
 */
function computeLinks(root, componentClasses) {
  const componentSet = new Set(componentClasses)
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
        const target = root.querySelector(`[id="${id}"]`)
        if (target) entry.ref.add(target.tagName.toLowerCase())
        else entry.refBroken = true
      }
    }
  }

  const walk = (node, inheritedOwner) => {
    const className = node.getAttribute?.('class') ?? ''
    const selfOwner = className.split(/\s+/).find((c) => componentSet.has(c)) ?? null
    const owner = selfOwner ?? inheritedOwner

    for (const attr of POINTING_ATTRS) {
      if (node.hasAttribute?.(attr)) record(owner, attr, node.getAttribute(attr))
    }

    for (const child of node.children ?? []) walk(child, owner)
  }

  walk(root, null)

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

function componentShape(root, componentClass) {
  const boundary = new RegExp(`\\b${componentClass}\\b`)
  const tags = new Set()
  const a11y = new Set()

  for (const node of [root, ...root.querySelectorAll('*')]) {
    const className = node.getAttribute?.('class')
    if (!className || !boundary.test(className)) continue

    tags.add(node.tagName.toLowerCase())
    for (const attribute of A11Y) {
      if (node.hasAttribute(attribute)) a11y.add(attribute)
    }
  }

  return { tags: [...tags].sort(), a11y: [...a11y].sort() }
}

describe('the contract itself', () => {
  it('is up to date with the templates', () => {
    // Everything below compares the pages against this JSON, so a stale file
    // would quietly validate them against yesterday's templates and report
    // success.
    expect(() =>
      execFileSync('node', [join(ROOT, 'scripts', 'extract-contract.mjs'), '--check'], {
        cwd: ROOT,
        stdio: 'pipe',
      }),
    ).not.toThrow()
  })
})

describe.each(Object.entries(contract.templates))('%s page', (name, spec) => {
  it('emits every class the static template does', () => {
    const emitted = classesIn(PAGES[name]())

    // Every class, including the three the page writes itself rather than
    // getting from a component: wsu-stack and wsu-prose are layout aids from
    // base.css, and the public template uses wsu-field__hint bare for a live
    // result count, which is page copy rather than a field.
    expect(spec.classes.filter((className) => !emitted.has(className)).sort()).toEqual([])
  })

  it('emits every data-wsu-* hook the shared runtime binds to', () => {
    const emitted = dataAttributesIn(PAGES[name]())

    // These are the behavioral half of the contract. Drop one and the markup
    // still looks right while the drawer, the theme toggle or the search
    // shortcut quietly stops working.
    expect(spec.dataAttributes.filter((attribute) => !emitted.has(attribute)).sort()).toEqual([])
  })

  it('uses the same tag and ARIA for every component in the contract', () => {
    const root = PAGES[name]()

    for (const [componentClass, expected] of Object.entries(spec.components)) {
      const actual = componentShape(root, componentClass)

      // A <nav> that becomes a <div> loses its landmark and the page still looks
      // identical, which is exactly why the tag is in the contract. Checked
      // both ways: a tag the contract never listed is this page quietly
      // diverging from the other three paths just as much as a dropped one.
      const missingTags = expected.tags.filter((tag) => !actual.tags.includes(tag))
      const extraTags = actual.tags.filter((tag) => !expected.tags.includes(tag))
      expect({ [componentClass]: { missingTags, extraTags } }).toEqual({
        [componentClass]: { missingTags: [], extraTags: [] },
      })

      const missingA11y = expected.a11y.filter((attribute) => !actual.a11y.includes(attribute))
      expect({ [componentClass]: missingA11y }).toEqual({ [componentClass]: [] })
    }
  })

  it('points every href, src, for and ARIA reference at the same target the template does', () => {
    const root = PAGES[name]()
    const actualLinks = computeLinks(root, Object.keys(spec.components))

    for (const [componentClass, expected] of Object.entries(spec.components)) {
      const expectedLinks = expected.links ?? {}
      const actual = actualLinks[componentClass] ?? {}

      for (const [attr, rule] of Object.entries(expectedLinks)) {
        const actualRule = actual[attr] ?? {}

        // An href or src with a URI scheme is a destination in its own
        // right, so every one the template uses has to appear here too. A
        // page may contain more than the template does (this page's error
        // summary also links a second field the static demo does not), so
        // extra targets are not flagged, the same "subset, never fewer" rule
        // the class and a11y checks already use. This is exactly the check
        // that would have caught HandleWayneUi emitting `url` where the Vue
        // chrome reads `href`, rendering an anchor with the attribute
        // missing or empty, so the expected target is not found at all.
        if (rule.external) {
          const actualExternal = actualRule.external ?? []
          const missing = rule.external.filter((value) => !actualExternal.includes(value))
          expect({ [componentClass]: { [attr]: missing } }).toEqual({
            [componentClass]: { [attr]: [] },
          })
        }

        // An in-app route, a relative asset path, or this project's "#"
        // placeholder link is allowed to differ between the static template
        // and a real application, so only presence is compared here, not the
        // literal string.
        if (rule.route) {
          const hasSomething = Boolean(
            actualRule.route || actualRule.external?.length || actualRule.ref?.length,
          )
          expect({ [componentClass]: { [attr]: hasSomething } }).toEqual({
            [componentClass]: { [attr]: true },
          })
        }

        // for, aria-controls, aria-describedby, aria-labelledby, headers, and
        // a fragment href like "#main", point at an id. The id string itself
        // is allowed to differ per render, so what has to match is the kind
        // of element every reference the template makes resolves to, again
        // as a subset: this page's error summary also links a checkbox's
        // input, a second kind of target the static template never shows.
        if (rule.ref) {
          const actualRef = actualRule.ref ?? []
          const missing = rule.ref.filter((tag) => !actualRef.includes(tag))
          expect({ [componentClass]: { [attr]: missing } }).toEqual({
            [componentClass]: { [attr]: [] },
          })
        }
      }
    }

    // A reference that resolves to nothing is a defect regardless of what the
    // template does, checked for every component this page renders, not only
    // the ones the contract records a rule for.
    for (const [componentClass, attrs] of Object.entries(actualLinks)) {
      for (const [attr, rule] of Object.entries(attrs)) {
        expect({ [componentClass]: { [attr]: rule.refBroken ?? false } }).toEqual({
          [componentClass]: { [attr]: false },
        })
      }
    }
  })

  it('keeps the landmarks that make the shell navigable', () => {
    const root = PAGES[name]()

    expect(root.querySelector('.wsu-skip-link')).not.toBeNull()

    const main = root.querySelector('main#main')
    expect(main).not.toBeNull()
    // Without tabindex the skip link scrolls but does not move focus, so it
    // works for a mouse user and does nothing at all for a keyboard one.
    expect(main.getAttribute('tabindex')).toBe('-1')

    // `lang` belongs to the host document. resources/views/app.blade.php
    // supplies it, and tests/Feature/InertiaPropsTest.php checks it is there.
    expect(spec.landmarks.lang).toBe(true)

    for (const landmark of root.querySelectorAll('nav')) {
      expect(landmark.hasAttribute('aria-label') || landmark.hasAttribute('aria-labelledby')).toBe(
        true,
      )
    }
  })
})

describe('settled decisions', () => {
  it('gives the internal page one compact bar and no masthead', () => {
    const root = PAGES.internal()

    expect(root.querySelector('.wsu-app-bar').classList).toContain(
      contract.decisions.internal.chrome,
    )
    expect(contract.decisions.internal.hasOfficialMasthead).toBe(false)
    expect(root.querySelector('.wsuheader')).toBeNull()
    expect(root.querySelector('.wsu-masthead')).toBeNull()

    // The inline field, with a row that opens beneath the bar at narrow widths.
    expect(root.querySelector('.wsu-app-bar__search--expandable')).toBeNull()
    expect(root.querySelector('.wsu-app-bar__search-row')).not.toBeNull()
  })

  it('gives the public page the official chrome and an expanding search', () => {
    const root = PAGES.public()

    expect(contract.decisions.public.hasOfficialMasthead).toBe(true)
    // The real @waynestate components, not a copy of their markup.
    expect(root.querySelector('.wsuheader')).not.toBeNull()
    expect(root.querySelector('.wsufooter')).not.toBeNull()
    expect(root.querySelector('.wsu-app-bar--compact')).toBeNull()

    const search = root.querySelector('.wsu-app-bar__search')
    expect(search.classList).toContain('wsu-app-bar__search--expandable')
    expect(search.hasAttribute('data-wsu-search-expand')).toBe(true)
    expect(root.querySelector('.wsu-app-bar__search-row')).toBeNull()
  })
})

describe('the shared props reach the chrome', () => {
  it('renders the trail, the heading and the identity the server sent', () => {
    const root = PAGES.internal()
    const { app, breadcrumbs, user } = registrationProps.wayneUi

    const crumbs = [...root.querySelectorAll('.wsu-breadcrumbs__item')].map((li) =>
      li.textContent.trim(),
    )
    expect(crumbs).toEqual(breadcrumbs.map((crumb) => crumb.label))

    // The last crumb is the page you are on, so it is marked rather than linked.
    // A link to here is a link that does nothing.
    const current = root.querySelector('.wsu-breadcrumbs__item [aria-current="page"]')
    expect(current.textContent.trim()).toBe('Select courses')
    expect(current.tagName.toLowerCase()).toBe('span')

    expect(root.querySelector('.wsu-page-header__title').textContent.trim()).toBe(app.heading)
    expect(root.querySelector('.wsu-page-header__subtitle').textContent.trim()).toBe(app.subheading)
    expect(root.querySelector('.wsu-app-bar__brand').textContent.trim()).toBe(app.name)
    expect(root.querySelector('.wsu-app-bar__user').textContent.trim()).toBe(user.label)
  })

  it('lets the server decide which navigation item is current', () => {
    const root = PAGES.internal()

    // Only the server knows the route name. A component comparing
    // window.location.pathname gets it wrong for every route with a parameter,
    // and gets it differently wrong from the Blade components.
    const currentItems = [...root.querySelectorAll('.wsu-app-bar__item[aria-current="page"]')]
    expect(currentItems.map((a) => a.textContent.trim())).toEqual(['Term'])

    // Two, not one: "Select courses" from the sidebar's own sections, and
    // "Term" from its repeated copy of the bar's primary nav, both driven by
    // the same server answer rather than two separate guesses.
    const currentLinks = [...root.querySelectorAll('.wsu-sidebar__link[aria-current="page"]')]
    expect(currentLinks.map((a) => a.textContent.trim())).toEqual(['Term', 'Select courses'])
  })

  it('shows the environment ribbon in words, not by color alone', () => {
    const ribbon = PAGES.internal().querySelector('.wsu-env-ribbon')

    expect(ribbon.getAttribute('role')).toBe('status')
    expect(ribbon.textContent).toContain(registrationProps.wayneUi.environment.label)
  })
})

describe('server-side validation errors', () => {
  it('wires each message to the field it belongs to, with nothing passed per field', () => {
    const root = PAGES.internal()

    const textarea = root.querySelector('textarea#reason')
    expect(textarea.getAttribute('aria-invalid')).toBe('true')

    const describedBy = textarea.getAttribute('aria-describedby').split(' ')
    expect(describedBy).toContain('reason-error')

    // The id in aria-describedby has to resolve to an element that exists.
    const message = root.querySelector('#reason-error')
    expect(message).not.toBeNull()
    expect(message.classList).toContain('wsu-field__error')
    expect(message.textContent.trim()).toBe(registrationProps.errors.reason)

    // Text with an icon, never the red border alone (WCAG 1.4.1, 3.3.1).
    expect(message.querySelector('svg.wsu-icon')).not.toBeNull()
  })

  it('summarizes every failure at the top of the form and links each to its field', () => {
    const root = PAGES.internal()
    const summary = root.querySelector('.wsu-error-summary')

    expect(summary).not.toBeNull()
    // Focusable, because after a failed submit the user is left at the top of
    // the page with no idea which of four fields is wrong (WCAG 3.3.1).
    expect(summary.getAttribute('tabindex')).toBe('-1')

    const entries = [...summary.querySelectorAll('a')]
    expect(entries.map((a) => a.getAttribute('href'))).toEqual(['#reason', '#advisor'])
    expect(entries.map((a) => a.textContent.trim())).toEqual([
      registrationProps.errors.reason,
      registrationProps.errors.advisor,
    ])

    // Every target exists.
    for (const entry of entries) {
      expect(root.querySelector(entry.getAttribute('href'))).not.toBeNull()
    }
  })
})
