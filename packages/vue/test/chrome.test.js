/**
 * Tier 1 chrome.
 *
 * These assertions are the contract between this package and
 * @waynestate/wayne-ui-css: the class names, the ARIA that the stylesheet
 * keys off (aria-current in particular), and the data attributes the shared
 * runtime binds to. If any of them changes here without changing there, one of
 * the four consumer paths stops matching the others.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { auditComponent, mountInPage } from './helpers.js'

import AppBar from '../src/components/AppBar.vue'
import AppSearch from '../src/components/AppSearch.vue'
import AppShell from '../src/components/AppShell.vue'
import Breadcrumbs from '../src/components/Breadcrumbs.vue'
import EnvRibbon from '../src/components/EnvRibbon.vue'
import Footer from '../src/components/Footer.vue'
import Icon from '../src/components/Icon.vue'
import Masthead from '../src/components/Masthead.vue'
import PageHeader from '../src/components/PageHeader.vue'
import Sidebar from '../src/components/Sidebar.vue'
import SidebarNav from '../src/components/SidebarNav.vue'
import SkipLink from '../src/components/SkipLink.vue'
import UniversityFooter from '../src/components/UniversityFooter.vue'

const contract = JSON.parse(
  readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'contract', 'markup-contract.json'),
    'utf8',
  ),
)

describe('Icon', () => {
  it('is decorative by default', () => {
    const icon = mount(Icon, { props: { name: 'menu' } })
    expect(icon.classes()).toContain('wsu-icon')
    expect(icon.attributes('aria-hidden')).toBe('true')
    expect(icon.attributes('role')).toBeUndefined()
    expect(icon.find('use').attributes('href')).toBe('/assets/wayne-ui/icons.svg#wsu-menu')
  })

  it('becomes an image with a name when labeled', () => {
    const icon = mount(Icon, { props: { name: 'search', label: 'Search' } })
    expect(icon.attributes('aria-hidden')).toBeUndefined()
    expect(icon.attributes('role')).toBe('img')
    expect(icon.find('title').text()).toBe('Search')
    expect(icon.attributes('aria-labelledby')).toBe(icon.find('title').attributes('id'))
  })

  it('reads the sprite location from provide()', () => {
    const icon = mount(Icon, {
      props: { name: 'menu' },
      global: { provide: { [Symbol.for('wsu-icon-sprite')]: '/x.svg' } },
    })
    // The real key is a module-local Symbol, so this only checks the default
    // survives an unrelated provide rather than being overwritten by one.
    expect(icon.find('use').attributes('href')).toBe('/assets/wayne-ui/icons.svg#wsu-menu')
  })
})

describe('SkipLink', () => {
  it('points at the shell main region', () => {
    const link = mount(SkipLink)
    expect(link.classes()).toContain('wsu-skip-link')
    expect(link.attributes('href')).toBe('#main')
    expect(link.text()).toBe('Skip to main content')
  })
})

describe('EnvRibbon', () => {
  it('renders nothing in production', () => {
    expect(mount(EnvRibbon, { props: { environment: 'production' } }).html()).toBe('<!--v-if-->')
  })

  it('states the environment in words, not just color', () => {
    const ribbon = mount(EnvRibbon, { props: { environment: 'Staging' } })
    expect(ribbon.classes()).toContain('wsu-env-ribbon')
    expect(ribbon.attributes('role')).toBe('status')
    expect(ribbon.text()).toContain('Staging')
  })

  /**
   * Laravel shares `production` as a boolean and this component wanted an
   * array, so binding the documented shared props straight in threw
   * `props.production.includes is not a function` and took the page down. Two
   * halves of one system disagreed about the type of a prop they share by name.
   */
  it('accepts the boolean production flag Laravel actually shares', () => {
    expect(mount(EnvRibbon, { props: { environment: 'production', production: true } }).html())
      .toBe('<!--v-if-->')
    expect(mount(EnvRibbon, { props: { environment: 'staging', production: false } }).classes())
      .toContain('wsu-env-ribbon')
  })

  it('still accepts the list of environment names', () => {
    expect(mount(EnvRibbon, { props: { environment: 'staging' } }).classes())
      .toContain('wsu-env-ribbon')
    expect(mount(EnvRibbon, { props: { environment: 'prod' } }).html()).toBe('<!--v-if-->')
  })
})

describe('AppBar', () => {
  const props = {
    variant: 'compact',
    title: 'Course Registration',
    mark: '/marks/wsu-shield.svg',
    user: 'ee6515',
    search: true,
    nav: [
      { label: 'Term', href: '/term', current: true },
      { label: 'Catalog', href: '/catalog' },
    ],
  }

  it('emits the compact bar markup from the static example', () => {
    const bar = mountInPage(AppBar, { props })

    expect(bar.classes()).toEqual(expect.arrayContaining(['wsu-app-bar', 'wsu-app-bar--compact']))
    expect(bar.find('.wsu-app-bar__inner').exists()).toBe(true)
    expect(bar.find('.wsu-app-bar__mark img').attributes('alt')).toBe('Wayne State University')
    expect(bar.find('.wsu-app-bar__divider').attributes('aria-hidden')).toBe('true')
    expect(bar.find('.wsu-app-bar__brand').text()).toBe('Course Registration')
    expect(bar.find('.wsu-app-bar__end').exists()).toBe(true)
    expect(bar.find('.wsu-app-bar__user').text()).toContain('ee6515')
  })

  it('marks the current nav item with aria-current, which is what the CSS styles', () => {
    const bar = mountInPage(AppBar, { props })
    const items = bar.findAll('.wsu-app-bar__item')

    expect(items).toHaveLength(2)
    expect(items[0].attributes('aria-current')).toBe('page')
    expect(items[1].attributes('aria-current')).toBeUndefined()
  })

  it('gives a nav item icon the class the contract records, as Blade does', () => {
    // The same value php/tests asserts for <x-wsu::app-bar>, so the glyph
    // renders at one size and strength whichever path drew it.
    const { class: itemIconClass } = contract.decisions.appBarItemIcon
    const bar = mountInPage(AppBar, {
      props: {
        ...props,
        nav: [
          { label: 'Select courses', href: '/courses', icon: 'clipboard-list', current: true },
          { label: 'Catalog', href: '/catalog' },
        ],
      },
    })
    const items = bar.findAll('.wsu-app-bar__item')
    const icon = items[0].find('svg')

    expect(icon.classes()).toEqual(['wsu-icon', itemIconClass])
    expect(icon.attributes('aria-hidden')).toBe('true')
    expect(icon.find('use').attributes('href')).toMatch(/#wsu-clipboard-list$/)
    expect(items[0].text()).toBe('Select courses')
    expect(items[1].find('svg').exists()).toBe(false)
  })

  it('wires the drawer and search through the shared runtime attributes', () => {
    const bar = mountInPage(AppBar, { props })

    expect(bar.find('[data-wsu-drawer-toggle]').attributes('data-wsu-drawer-toggle')).toBe(
      'app-sidebar',
    )
    expect(bar.find('.wsu-app-bar__toggle--nav').text()).toContain('Open navigation menu')

    const row = bar.find('.wsu-app-bar__search-row')
    expect(row.attributes('hidden')).toBeDefined()
    expect(bar.find('.wsu-app-bar__search-toggle').attributes('data-wsu-search-toggle')).toBe(
      row.attributes('id'),
    )
  })

  it('labels the theme toggle before the runtime has run', () => {
    const bar = mountInPage(AppBar, { props })
    const toggle = bar.find('[data-wsu-theme-toggle]')

    expect(toggle.attributes('aria-label')).toMatch(/Switch to (light|dark) theme/)
    expect(toggle.attributes('aria-pressed')).toMatch(/true|false/)
  })

  /**
   * The theme toggle is named by aria-label, not by a .wsu-sr-only span like
   * the menu button and the search toggle. This was documented as a
   * .wsu-sr-only name on every icon-only control in the bar, which does not
   * hold for this one control on any path: even Blade's markup, which does
   * carry a .wsu-sr-only span here, has it superseded by aria-label the
   * moment wayne-ui-css/theme runs, confirmed against a real accessibility
   * tree. Locking in the mechanism this component actually uses, so the
   * corrected claim in components.mjs cannot silently drift again.
   */
  it('names the theme toggle by aria-label rather than a .wsu-sr-only span', () => {
    const bar = mountInPage(AppBar, { props })
    const toggle = bar.find('[data-wsu-theme-toggle]')

    expect(toggle.find('.wsu-sr-only').exists()).toBe(false)
  })

  it('rests search as an expanding field beneath a masthead', () => {
    const bar = mountInPage(AppBar, {
      props: {
        ...props,
        variant: 'default',
        searchVariant: 'expandable',
        mark: '',
        searchHint: 'Searches this catalog, not wayne.edu.',
      },
    })

    expect(bar.classes()).not.toContain('wsu-app-bar--compact')

    const form = bar.find('.wsu-app-bar__search')
    expect(form.classes()).toContain('wsu-app-bar__search--expandable')
    // The runtime owns the expand/collapse behavior, keyed off this attribute.
    expect(form.attributes('data-wsu-search-expand')).toBeDefined()
    expect(form.find('.wsu-app-bar__search-trigger').text()).toContain('Search this application')

    // Nothing to reveal below the bar, and no second icon button beside it.
    expect(bar.find('.wsu-app-bar__search-row').exists()).toBe(false)
    expect(bar.find('.wsu-app-bar__search-toggle').exists()).toBe(false)
  })

  it('has no accessibility violations', async () => {
    expect(await auditComponent(AppBar, { props, host: 'div' })).toHaveNoViolations()
  })

  /**
   * `linkAs` follows Sidebar's own nav (`SidebarNav.vue`) and `Breadcrumbs.vue`:
   * a caller passes Inertia's `Link` or RouterLink here to keep client-side
   * navigation on the bar's primary nav, the links most likely to be clicked
   * first. Default stays a plain `<a>`, asserted throughout this describe
   * block already, so this only has to prove the substitution happens and
   * carries the right href.
   */
  it('renders nav items through a supplied link component, with the href it needs', () => {
    const StubLink = {
      props: ['href'],
      template: '<a data-stub-link :href="href"><slot /></a>',
    }
    const bar = mountInPage(AppBar, { props: { ...props, linkAs: StubLink } })
    const links = bar.findAll('[data-stub-link]')

    expect(links).toHaveLength(2)
    expect(links[0].attributes('href')).toBe('/term')
    expect(links[1].attributes('href')).toBe('/catalog')
  })
})

describe('AppSearch', () => {
  it('is a named search landmark with a labeled field', () => {
    const search = mountInPage(AppSearch, { props: { label: 'Search courses' } })
    const form = search.find('form')

    expect(form.classes()).toContain('wsu-app-bar__search')
    expect(form.attributes('role')).toBe('search')

    const input = search.find('input')
    expect(input.classes()).toContain('wsu-app-bar__search-field')
    expect(search.find('label').attributes('for')).toBe(input.attributes('id'))
    expect(search.find('label').classes()).toContain('wsu-sr-only')
  })

  it('describes the keyboard shortcut in words and hides the glyph', () => {
    const search = mountInPage(AppSearch, { props: { hotkey: true } })
    const input = search.find('input')

    expect(input.attributes('data-wsu-search-hotkey')).toBeDefined()
    const hintId = input.attributes('aria-describedby')
    expect(document.getElementById(hintId).textContent).toContain('Command or Control plus K')
    expect(search.find('kbd').attributes('aria-hidden')).toBe('true')
    expect(search.find('kbd').classes()).toContain('wsu-app-bar__search-hint')
  })

  it('emits its query when there is no form action to navigate to', async () => {
    const search = mountInPage(AppSearch, { props: { modelValue: 'calculus' } })
    await search.find('form').trigger('submit')
    expect(search.emitted('submit')[0]).toEqual(['calculus'])
  })

  it('names the trigger and the field when it expands', () => {
    const search = mountInPage(AppSearch, {
      props: { expandable: true, hotkey: true, label: 'Search the course catalog' },
    })

    // AppSearch has two root siblings now (the field, and its label outside
    // the form for the inline variant), so .classes() on the wrapper itself
    // would read the mount point rather than the form.
    expect(search.find('form').classes()).toContain('wsu-app-bar__search--expandable')
    // The trigger is the control while collapsed, so it carries the name too.
    expect(search.find('.wsu-app-bar__search-trigger').text()).toBe('Search the course catalog')
    // No glyph hint: there is nowhere to put it while the field is an icon.
    expect(search.find('kbd').exists()).toBe(false)
  })

  it('has no accessibility violations', async () => {
    expect(
      await auditComponent(AppSearch, { props: { hotkey: true } }),
    ).toHaveNoViolations()

    expect(
      await auditComponent(AppSearch, {
        props: { expandable: true, hotkey: true, hint: 'Searches this catalog, not wayne.edu.' },
      }),
    ).toHaveNoViolations()
  })
})

describe('Masthead', () => {
  it('is a div, not a second banner landmark', () => {
    const masthead = mountInPage(Masthead, { props: { links: [{ label: 'Login', href: '/in' }] } })
    expect(masthead.element.tagName).toBe('DIV')
    expect(masthead.classes()).toContain('wsu-masthead')
    expect(masthead.find('.wsu-masthead__inner').exists()).toBe(true)
    expect(masthead.find('.wsu-masthead__link').text()).toBe('Login')
  })

  it('is still a landmark, just not banner, so the wordmark and links are reachable', () => {
    const masthead = mountInPage(Masthead, { props: { links: [{ label: 'Login', href: '/in' }] } })
    expect(masthead.attributes('role')).toBe('region')
    expect(masthead.attributes('aria-label')).toBeTruthy()
    // Distinct from AppBar's own nav, which is labeled "Primary" by default.
    expect(masthead.attributes('aria-label')).not.toBe('Primary')
  })

  it('seats the search submit inside the field wrapper', () => {
    const masthead = mountInPage(Masthead, { props: { search: true } })
    const form = masthead.find('.wsu-masthead__search')

    expect(form.attributes('role')).toBe('search')
    expect(form.find('.wsu-masthead__search-field').exists()).toBe(true)
    // The wrapper owns the focus ring, so the button must be inside it.
    expect(form.find('.wsu-btn').exists()).toBe(true)
    // Pinned to match masthead.blade.php and the standalone wsu_masthead():
    // both server paths render `--ghost`, and this must not drift back to
    // `--icon`.
    expect(form.find('.wsu-btn').classes()).toContain('wsu-btn--ghost')
    expect(form.find('.wsu-btn').classes()).not.toContain('wsu-btn--icon')
  })

  it('has no accessibility violations', async () => {
    expect(
      await auditComponent(Masthead, {
        props: { search: true, wordmark: '/wordmark.svg', links: [{ label: 'Login', href: '/in' }] },
        host: 'div',
      }),
    ).toHaveNoViolations()
  })
})

describe('Sidebar', () => {
  it('is hidden in markup so its links are out of the tab order while collapsed', () => {
    const sidebar = mountInPage(Sidebar, { props: { id: 'app-sidebar', label: 'Sections' } })
    const nav = sidebar.find('nav')

    expect(nav.classes()).toContain('wsu-sidebar')
    expect(nav.attributes('hidden')).toBeDefined()
    expect(nav.attributes('tabindex')).toBe('-1')
    expect(nav.attributes('aria-label')).toBe('Sections')
    expect(sidebar.find('.wsu-sidebar__inner').exists()).toBe(true)
  })

  it('pairs with a backdrop the runtime can toggle', () => {
    const sidebar = mountInPage(Sidebar, { props: { id: 'app-sidebar' } })
    const backdrop = sidebar.find('.wsu-drawer-backdrop')

    expect(backdrop.attributes('data-wsu-drawer-backdrop')).toBe('app-sidebar')
    expect(backdrop.attributes('hidden')).toBeDefined()
    expect(sidebar.find('[data-wsu-drawer-close]').text()).toContain('Close navigation menu')
  })

  it('renders no primary-nav group when the slot is empty', () => {
    const sidebar = mountInPage(Sidebar, { props: { id: 'app-sidebar' } })
    expect(sidebar.find('.wsu-sidebar__primary-nav').exists()).toBe(false)
  })

  it('repeats the bar nav for the width at which the bar hides its own copy', () => {
    const sidebar = mountInPage(Sidebar, {
      props: { id: 'app-sidebar' },
      slots: {
        'primary-nav': '<li><a class="wsu-sidebar__link" href="/" aria-current="page">Term</a></li>',
      },
    })
    const group = sidebar.find('.wsu-sidebar__primary-nav')
    const list = group.find('.wsu-sidebar__list')

    expect(group.exists()).toBe(true)
    expect(list.attributes('aria-label')).toBe('Primary')
    expect(list.find('[aria-current="page"]').text()).toBe('Term')
  })
})

describe('SidebarNav', () => {
  const items = [
    { label: 'Select courses', href: '/courses', icon: 'clipboard-list', current: true },
    {
      label: 'My schedule',
      href: '/schedule',
      icon: 'calendar',
      children: [{ label: 'Winter 2027', href: '/schedule/w27' }],
    },
  ]

  it('names the list with a real heading rather than an aria-label string', () => {
    const nav = mountInPage(SidebarNav, { props: { heading: 'Registration', items } })
    const heading = nav.find('.wsu-sidebar__heading')
    const list = nav.find('.wsu-sidebar__list')

    expect(heading.text()).toBe('Registration')
    expect(list.attributes('aria-labelledby')).toBe(heading.attributes('id'))
  })

  it('marks the current page and nests one level', () => {
    const nav = mountInPage(SidebarNav, { props: { heading: 'Registration', items } })
    const links = nav.findAll('.wsu-sidebar__link')

    expect(links[0].attributes('aria-current')).toBe('page')
    expect(links[1].attributes('aria-current')).toBeUndefined()
    expect(nav.find('.wsu-sidebar__sublist').exists()).toBe(true)
  })

  it('renders the href a real link needs', () => {
    const nav = mountInPage(SidebarNav, { props: { heading: 'Registration', items } })
    const links = nav.findAll('.wsu-sidebar__link')

    expect(links[0].attributes('href')).toBe('/courses')
    expect(nav.find('.wsu-sidebar__sublist .wsu-sidebar__link').attributes('href')).toBe(
      '/schedule/w27',
    )
  })

  it('renders a whole grouped sidebar from one items prop, the shape HandleWayneUi emits', () => {
    // wayneUi.nav.sidebar arrives as exactly this shape: a list of groups, each
    // with its own 'heading' and 'items', nested entries under 'items' rather
    // than 'children'. The Inertia guide's own layout renders it through one
    // <SidebarNav :items="wsu.nav.sidebar" />, not a loop, so the component has
    // to recognize the grouped shape on its own.
    const grouped = [
      {
        heading: 'Registration',
        items: [
          { label: 'Select courses', href: '/register', current: false },
          {
            label: 'My schedule',
            href: '/schedule',
            current: true,
            items: [{ label: 'Winter 2027', href: '/schedule/w27', current: false }],
          },
        ],
      },
      {
        heading: 'Records',
        items: [{ label: 'Transcripts', href: '/records/transcripts', current: false }],
      },
    ]

    const nav = mountInPage(SidebarNav, { props: { items: grouped } })
    const headings = nav.findAll('.wsu-sidebar__heading')
    const lists = nav.findAll('.wsu-sidebar__list')

    expect(headings.map((heading) => heading.text())).toEqual(['Registration', 'Records'])
    expect(lists).toHaveLength(2)
    expect(lists[0].attributes('aria-labelledby')).toBe(headings[0].attributes('id'))
    expect(lists[1].attributes('aria-labelledby')).toBe(headings[1].attributes('id'))

    const links = nav.findAll('.wsu-sidebar__link')
    expect(links.map((link) => link.attributes('href'))).toEqual([
      '/register',
      '/schedule',
      '/schedule/w27',
      '/records/transcripts',
    ])

    // A group's child can be current without the whole grouped shape collapsing
    // to one blank, wrongly targeted link, the defect this component shipped.
    expect(links[1].attributes('aria-current')).toBe('page')
  })

  it('has no accessibility violations', async () => {
    expect(
      await auditComponent(SidebarNav, { props: { heading: 'Registration', items }, host: 'nav' }),
    ).toHaveNoViolations()
  })
})

describe('Breadcrumbs', () => {
  const items = [
    { label: 'Home', href: '/' },
    { label: 'Registration', href: '/registration' },
    { label: 'Select courses', href: '/registration/courses' },
  ]

  it('ends in a non-link marked aria-current', () => {
    const crumbs = mountInPage(Breadcrumbs, { props: { items } })

    expect(crumbs.attributes('aria-label')).toBe('Breadcrumb')
    expect(crumbs.findAll('.wsu-breadcrumbs__link')).toHaveLength(2)

    const current = crumbs.find('[aria-current="page"]')
    expect(current.element.tagName).toBe('SPAN')
    expect(current.text()).toBe('Select courses')
  })

  it('hides its separators from assistive technology', () => {
    const crumbs = mountInPage(Breadcrumbs, { props: { items } })
    const separators = crumbs.findAll('.wsu-breadcrumbs__separator')

    expect(separators).toHaveLength(2)
    separators.forEach((separator) => expect(separator.attributes('aria-hidden')).toBe('true'))
  })

  it('has no accessibility violations', async () => {
    expect(await auditComponent(Breadcrumbs, { props: { items } })).toHaveNoViolations()
  })
})

describe('PageHeader', () => {
  it('renders the title at the requested heading level', () => {
    const header = mountInPage(PageHeader, {
      props: { title: 'Select courses', subtitle: 'Winter 2027', level: 2 },
    })

    expect(header.classes()).toContain('wsu-page-header')
    expect(header.find('h2').classes()).toContain('wsu-page-header__title')
    // The subtitle is a description, not a rung in the heading outline.
    expect(header.find('p').classes()).toContain('wsu-page-header__subtitle')
  })

  it('renders actions only when given', () => {
    expect(mountInPage(PageHeader, { props: { title: 'x' } }).find('.wsu-page-header__actions').exists()).toBe(false)

    const withActions = mountInPage(PageHeader, {
      props: { title: 'x' },
      slots: { actions: '<button type="button">Export</button>' },
    })
    expect(withActions.find('.wsu-page-header__actions').exists()).toBe(true)
  })
})

describe('Footer', () => {
  it('emits the internal-application footer contract', () => {
    const footer = mountInPage(Footer, {
      props: { mark: '/warrior-strong.svg', links: [{ label: 'wayne.edu', href: 'https://wayne.edu/' }] },
    })

    expect(footer.element.tagName).toBe('FOOTER')
    expect(footer.classes()).toContain('wsu-footer')
    expect(footer.find('.wsu-footer__inner').exists()).toBe(true)
    expect(footer.find('.wsu-footer__mark img').exists()).toBe(true)
    expect(footer.find('.wsu-footer__mark').attributes('role')).toBeUndefined()
    expect(footer.find('.wsu-footer__links a').text()).toBe('wayne.edu')
    expect(footer.find('.wsu-footer__meta').text()).toContain('Wayne State University')
  })

  /**
   * The documented Vue usage (`<Footer :links="links" />`, no `mark` prop) used
   * to render no mark element at all, so the accessible-name claim in
   * components.mjs was false under the component's own sample. `mark` now
   * defaults to true and this is the same role="img" + aria-label mechanism
   * apps/examples/static-html gives the mark, not a second one, confirmed
   * against a real accessibility tree (no separate `<img>`, one named element).
   */
  it('shows the standard mark by default, named the same way static-html names it', () => {
    const footer = mountInPage(Footer, { props: { links: [] } })
    const mark = footer.find('.wsu-footer__mark')

    expect(mark.exists()).toBe(true)
    expect(mark.attributes('role')).toBe('img')
    expect(mark.attributes('aria-label')).toBe('Warrior Strong')
    expect(mark.find('img').exists()).toBe(false)
  })

  it('hides the mark entirely when told to', () => {
    const footer = mountInPage(Footer, { props: { mark: false, links: [] } })
    expect(footer.find('.wsu-footer__mark').exists()).toBe(false)
  })

  /**
   * A string `mark` is a unit lockup, and it renders a literal `<img>` pinned to
   * that one file. That is the point of the prop, and it is also a trap: pass
   * the STANDARD Warrior Strong mark's own URL and the theme-swapping background
   * is replaced by a fixed light-theme image, which sits on the dark footer at a
   * measured 2.05:1 against a required 4.5:1.
   *
   * Both the Inertia example and the shadcn `wsu-footer` item did exactly that,
   * the registry item by default, so every consumer taking the default inherited
   * it. This test pins the distinction that makes the two cases different, so a
   * future change cannot quietly collapse them back together.
   */
  it('renders a real img only for a custom lockup, never for the standard mark', () => {
    const standard = mountInPage(Footer, { props: { mark: true, links: [] } })
    const custom = mountInPage(Footer, { props: { mark: '/marks/my-unit.svg', links: [] } })

    expect(standard.find('.wsu-footer__mark img').exists()).toBe(false)
    expect(standard.find('.wsu-footer__mark').attributes('role')).toBe('img')

    expect(custom.find('.wsu-footer__mark img').exists()).toBe(true)
    expect(custom.find('.wsu-footer__mark img').attributes('src')).toBe('/marks/my-unit.svg')
  })
})

describe('UniversityFooter', () => {
  const props = {
    mark: '/wordmark-reverse.svg',
    address: ['42 W. Warren Ave.', 'Detroit, MI 48202'],
    columns: [{ heading: 'Resources', links: [{ label: 'Academica', href: 'https://academica.aws.wayne.edu/' }] }],
  }

  it('carries the obligations a public page must publish, by default', () => {
    const footer = mountInPage(UniversityFooter, { props })
    const links = footer.findAll('.wsu-university-footer__legal a')
    const legal = links.map((a) => [a.text(), a.attributes('href')])

    expect(legal).toContainEqual(['Accessibility', 'https://wayne.edu/accessibility/'])
    expect(legal).toContainEqual(['Privacy and University Policies', 'https://wayne.edu/policies'])
  })

  it('labels each link group with its visible heading', () => {
    const footer = mountInPage(UniversityFooter, { props })
    const heading = footer.find('.wsu-university-footer__heading')
    const list = footer.find('.wsu-university-footer__list')

    expect(heading.text()).toBe('Resources')
    expect(list.attributes('aria-labelledby')).toBe(heading.attributes('id'))
    expect(footer.find('address').classes()).toContain('wsu-university-footer__address')
  })

  it('has no accessibility violations', async () => {
    expect(await auditComponent(UniversityFooter, { props, host: 'div' })).toHaveNoViolations()
  })
})

describe('AppShell', () => {
  it('lays out the four rows and gives main a focusable target for the skip link', () => {
    const shell = mountInPage(AppShell, {
      slots: {
        bar: '<header class="wsu-app-bar"></header>',
        sidebar: '<nav class="wsu-sidebar" aria-label="Sections"></nav>',
        footer: '<footer class="wsu-footer"></footer>',
        default: '<p>Content</p>',
      },
    })

    expect(shell.classes()).toEqual(expect.arrayContaining(['wsu-shell', 'wsu-shell--sidebar']))
    const main = shell.find('main')
    expect(main.classes()).toContain('wsu-shell__main')
    expect(main.attributes('id')).toBe('main')
    expect(main.attributes('tabindex')).toBe('-1')
    expect(shell.find('.wsu-shell__body').exists()).toBe(true)
  })

  it('drops the sidebar modifier when there is no sidebar slot', () => {
    const shell = mountInPage(AppShell, { slots: { default: '<p>Content</p>' } })
    expect(shell.classes()).not.toContain('wsu-shell--sidebar')
  })

  it('wraps content in a panel only when centered', () => {
    const shell = mountInPage(AppShell, {
      props: { centered: true, panel: true },
      slots: { default: '<p>Sign in</p>' },
    })
    expect(shell.classes()).toContain('wsu-shell--centered')
    expect(shell.find('.wsu-shell__panel').exists()).toBe(true)
  })
})
