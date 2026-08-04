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

    // These are the behavioural half of the contract. Drop one and the markup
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

  it('shows the environment ribbon in words, not by colour alone', () => {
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

  it('summarises every failure at the top of the form and links each to its field', () => {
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
