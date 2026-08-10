/**
 * Tier 2 components.
 *
 * The assertions concentrate on the parts a visual review cannot catch: the
 * roles and ARIA state, the keyboard contract, and the fact that every status
 * is carried in text as well as in color.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { auditComponent, flushTransitions, mountInPage } from './helpers.js'

import Accordion from '../src/components/Accordion.vue'
import Alert from '../src/components/Alert.vue'
import Avatar from '../src/components/Avatar.vue'
import Badge from '../src/components/Badge.vue'
import Browser from '../src/components/Browser.vue'
import Button from '../src/components/Button.vue'
import Card from '../src/components/Card.vue'
import Carousel from '../src/components/Carousel.vue'
import Chat from '../src/components/Chat.vue'
import CodeBlock from '../src/components/CodeBlock.vue'
import Countdown from '../src/components/Countdown.vue'
import DataTable from '../src/components/DataTable.vue'
import Dialog from '../src/components/Dialog.vue'
import Divider from '../src/components/Divider.vue'
import EmptyState from '../src/components/EmptyState.vue'
import Kbd from '../src/components/Kbd.vue'
import Loading from '../src/components/Loading.vue'
import StatusDot from '../src/components/StatusDot.vue'
import Pagination from '../src/components/Pagination.vue'
import Phone from '../src/components/Phone.vue'
import Progress from '../src/components/Progress.vue'
import Skeleton from '../src/components/Skeleton.vue'
import Stat from '../src/components/Stat.vue'
import Tabs from '../src/components/Tabs.vue'
import Terminal from '../src/components/Terminal.vue'
import TextRotate from '../src/components/TextRotate.vue'
import Timeline from '../src/components/Timeline.vue'
import Toast from '../src/components/Toast.vue'
import Toasts from '../src/components/Toasts.vue'
import Window from '../src/components/Window.vue'
import { pushToast, useToasts } from '../src/composables/toasts.js'

describe('Button', () => {
  it('composes the documented class names', () => {
    const button = mount(Button, { props: { variant: 'outline', size: 'sm' }, slots: { default: 'Export' } })
    expect(button.classes()).toEqual(
      expect.arrayContaining(['wsu-btn', 'wsu-btn--outline', 'wsu-btn--sm']),
    )
    expect(button.attributes('type')).toBe('button')
  })

  it('gives an icon-only button a name', () => {
    const button = mount(Button, { props: { icon: true, label: 'Add course' } })
    expect(button.classes()).toContain('wsu-btn--icon')
    expect(button.find('.wsu-sr-only').text()).toBe('Add course')
  })

  /**
   * `label` cannot be made a required prop without a breaking change for
   * every already-published caller that omits it on a plain, labeled button
   * (label is also the override for those). An icon-only button with no
   * label instead renders unnamed, same as before, but now warns in
   * development, which Vue only ever runs the prop validator during. Blade's
   * equivalent throws outright, a hard failure a fresh template has no
   * published callers to break.
   */
  it('warns in development about an icon-only button with no label, but still renders it', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const button = mount(Button, { props: { icon: true } })

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('<Button icon> with no label'))
    expect(button.find('.wsu-sr-only').text()).toBe('')

    warn.mockRestore()
  })

  it('does not warn when an icon-only button has a label', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    mount(Button, { props: { icon: true, label: 'Settings' } })

    expect(warn).not.toHaveBeenCalled()

    warn.mockRestore()
  })

  it('disables an anchor with aria-disabled and no href, keeping it focusable', () => {
    const link = mount(Button, { props: { as: 'a', href: '/x', disabled: true }, slots: { default: 'Go' } })
    expect(link.element.tagName).toBe('A')
    expect(link.attributes('href')).toBeUndefined()
    expect(link.attributes('aria-disabled')).toBe('true')
    expect(link.attributes('disabled')).toBeUndefined()
  })

  it('marks itself busy rather than losing its label while loading', () => {
    const button = mount(Button, { props: { loading: true }, slots: { default: 'Saving' } })
    expect(button.attributes('aria-busy')).toBe('true')
    expect(button.text()).toContain('Saving')
  })

  it('has no accessibility violations', async () => {
    expect(
      await auditComponent(Button, { props: { icon: true, label: 'Add course' } }),
    ).toHaveNoViolations()
  })
})

describe('Avatar', () => {
  it('names the person in aria-label when it has only initials to show', () => {
    const avatar = mount(Avatar, { props: { name: 'Jane Rivera', size: 'sm' } })
    expect(avatar.classes()).toEqual(expect.arrayContaining(['wsu-avatar', 'wsu-avatar--sm']))
    expect(avatar.attributes('role')).toBe('img')
    expect(avatar.attributes('aria-label')).toBe('Jane Rivera')
    expect(avatar.text()).toBe('JR')
  })

  it('names the person in alt, and carries no redundant role, when it has a photo', () => {
    const avatar = mount(Avatar, { props: { name: 'Jane Rivera', src: '/jane.jpg' } })
    expect(avatar.attributes('role')).toBeUndefined()
    expect(avatar.attributes('aria-label')).toBeUndefined()
    expect(avatar.find('img').attributes('alt')).toBe('Jane Rivera')
  })

  it('has no accessibility violations', async () => {
    expect(await auditComponent(Avatar, { props: { name: 'Jane Rivera' } })).toHaveNoViolations()
  })
})

describe('Badge', () => {
  it('carries its status as a word inside the chip', () => {
    const badge = mount(Badge, { props: { variant: 'success' }, slots: { default: 'Open' } })
    expect(badge.classes()).toEqual(expect.arrayContaining(['wsu-badge', 'wsu-badge--success']))
    expect(badge.text()).toBe('Open')
  })
})

describe('StatusDot', () => {
  it('never carries the status by color alone', () => {
    const dot = mount(StatusDot, { props: { variant: 'success' }, slots: { default: 'Registration open' } })
    expect(dot.classes()).toEqual(expect.arrayContaining(['wsu-status-dot', 'wsu-status-dot--success']))
    // The dot is decorative; the word is what the status actually is (1.4.1).
    expect(dot.find('.wsu-status-dot__dot').attributes('aria-hidden')).toBe('true')
    expect(dot.text()).toBe('Registration open')
  })

  it('has no accessibility violations', async () => {
    expect(
      await auditComponent(StatusDot, { props: { variant: 'danger' }, slots: { default: 'Offline' } }),
    ).toHaveNoViolations()
  })
})

describe('Loading', () => {
  it('never carries its state by motion alone', () => {
    const loading = mount(Loading, { props: { label: 'Saving changes…' } })
    expect(loading.attributes('role')).toBe('status')
    expect(loading.classes()).toEqual(expect.arrayContaining(['wsu-loading', 'wsu-loading--brand']))
    expect(loading.find('.wsu-loading__spinner').attributes('aria-hidden')).toBe('true')
    expect(loading.text()).toBe('Saving changes…')
  })

  it('has no accessibility violations', async () => {
    expect(
      await auditComponent(Loading, { props: { label: 'Loading courses…' } }),
    ).toHaveNoViolations()
  })
})

describe('Kbd', () => {
  it('renders a real <kbd> rather than a styled span', () => {
    const kbd = mount(Kbd, { slots: { default: 'Esc' } })
    expect(kbd.element.tagName).toBe('KBD')
    expect(kbd.classes()).toContain('wsu-kbd')
    expect(kbd.text()).toBe('Esc')
  })

  it('has no accessibility violations', async () => {
    expect(await auditComponent(Kbd, { slots: { default: 'Esc' } })).toHaveNoViolations()
  })
})

describe('Divider', () => {
  it('carries a label as real content rather than a painted pseudo-element', () => {
    const divider = mount(Divider, { slots: { default: 'OR' } })
    expect(divider.attributes('role')).toBe('separator')
    expect(divider.classes()).toContain('wsu-divider')
    expect(divider.text()).toBe('OR')
  })

  it('adds aria-orientation only when it is actually vertical', () => {
    const horizontal = mount(Divider)
    expect(horizontal.attributes('aria-orientation')).toBeUndefined()

    const vertical = mount(Divider, { props: { vertical: true } })
    expect(vertical.classes()).toContain('wsu-divider--vertical')
    expect(vertical.attributes('aria-orientation')).toBe('vertical')
  })

  it('has no accessibility violations', async () => {
    expect(await auditComponent(Divider, { slots: { default: 'OR' } })).toHaveNoViolations()
  })
})

describe('Progress', () => {
  it('names what the number is, not only what it is', () => {
    const bar = mount(Progress, {
      props: { value: 12, max: 15, label: 'Credits enrolled toward the 15 required' },
    })
    expect(bar.element.tagName).toBe('PROGRESS')
    expect(bar.attributes('value')).toBe('12')
    expect(bar.attributes('max')).toBe('15')
    expect(bar.attributes('aria-label')).toBe('Credits enrolled toward the 15 required')
    expect(bar.classes()).toEqual(expect.arrayContaining(['wsu-progress', 'wsu-progress--brand']))
  })

  it('renders indeterminate when value is left out', () => {
    const bar = mount(Progress, { props: { label: 'Loading' } })
    expect(bar.attributes('value')).toBeUndefined()
  })

  it('has no accessibility violations', async () => {
    expect(
      await auditComponent(Progress, { props: { value: 4, max: 10, label: 'Uploading' } }),
    ).toHaveNoViolations()
  })
})

describe('Alert', () => {
  it('states the status in text as well as in color', () => {
    const alert = mount(Alert, { props: { variant: 'warning', title: 'Advising hold' } })
    expect(alert.classes()).toEqual(expect.arrayContaining(['wsu-alert', 'wsu-alert--warning']))
    expect(alert.find('.wsu-sr-only').text()).toBe('Warning:')
    expect(alert.find('.wsu-alert__title').text()).toBe('Advising hold')
    expect(alert.find('.wsu-alert__body').exists()).toBe(true)
  })

  it('interrupts only for failures', () => {
    expect(mount(Alert, { props: { variant: 'success' } }).attributes('role')).toBe('status')
    expect(mount(Alert, { props: { variant: 'danger' } }).attributes('role')).toBe('alert')
  })

  it('has no accessibility violations', async () => {
    expect(
      await auditComponent(Alert, {
        props: { variant: 'danger', title: 'Registration failed' },
        slots: { default: '<p>Try again in a moment.</p>' },
      }),
    ).toHaveNoViolations()
  })
})

describe('Card', () => {
  it('renders its title at the level the outline needs', () => {
    const card = mount(Card, { props: { title: 'Request an override', titleLevel: 3 } })
    expect(card.classes()).toContain('wsu-card')
    expect(card.find('h3').classes()).toContain('wsu-card__title')
    expect(card.find('.wsu-card__footer').exists()).toBe(false)
  })

  /**
   * The card wrapper itself never carries aria-labelledby: a plain div has no
   * implicit role, and confirmed against a real accessibility tree, ARIA
   * ignores a labeling attribute on one entirely (no region, no name). The
   * title instead carries a stable id, so a real landmark inside the card (a
   * form, most often, the way apps/examples/static-html does it) can point at
   * it with its own aria-labelledby.
   */
  it('gives the title an id rather than labeling the card wrapper', () => {
    const card = mount(Card, { props: { title: 'Request an override' } })

    expect(card.attributes('aria-labelledby')).toBeUndefined()
    const title = card.find('.wsu-card__title')
    expect(title.attributes('id')).toBeTruthy()
  })

  it('lets a caller override the generated title id', () => {
    const card = mount(Card, { props: { title: 'Request an override', titleId: 'override-title' } })
    expect(card.find('.wsu-card__title').attributes('id')).toBe('override-title')
  })

  it('gives no id to a title-less card', () => {
    const card = mount(Card, {})
    expect(card.find('.wsu-card__title').exists()).toBe(false)
  })
})

describe('Stat / EmptyState / Skeleton', () => {
  it('reads a stat label before its value', () => {
    const stat = mount(Stat, { props: { label: 'Credits enrolled', value: 12 } })
    expect(stat.find('.wsu-stat__label').text()).toBe('Credits enrolled')
    expect(stat.text()).toBe('Credits enrolled12')
  })

  it('says why a list is empty', () => {
    const empty = mount(EmptyState, { props: { icon: 'book-open', message: 'No saved plans yet.' } })
    expect(empty.classes()).toContain('wsu-empty')
    expect(empty.text()).toContain('No saved plans yet.')
    expect(empty.find('svg').attributes('aria-hidden')).toBe('true')
  })

  /**
   * role="status" used to default on for Blade only, so a filter or search
   * that empties a list on the Vue path announced nothing at all. `live`
   * now defaults to true here too, matching Blade's own default.
   */
  it('announces itself by default, matching Blade', () => {
    const empty = mount(EmptyState, { props: { message: 'No results.' } })
    expect(empty.attributes('role')).toBe('status')
  })

  it('stays silent when told the empty state was already there at first paint', () => {
    const empty = mount(EmptyState, { props: { message: 'Nothing yet.', live: false } })
    expect(empty.attributes('role')).toBeUndefined()
  })

  it('announces loading once and hides the placeholder shape', () => {
    const skeleton = mount(Skeleton, { props: { height: '2rem' } })
    const shape = skeleton.find('.wsu-skeleton')
    expect(shape.attributes('aria-hidden')).toBe('true')
    expect(skeleton.find('[role="status"]').text()).toBe('Loading')

    const silent = mount(Skeleton, { props: { label: '' } })
    expect(silent.find('[role="status"]').exists()).toBe(false)
  })
})

describe('DataTable', () => {
  const columns = [
    { key: 'course', label: 'Course', sortable: true },
    { key: 'title', label: 'Title' },
    { key: 'credits', label: 'Credits', sortable: true },
  ]
  const rows = [
    { course: 'MAT 2010', title: 'Calculus I', credits: 4 },
    { course: 'CSC 2110', title: 'Computer Science I', credits: 4 },
    { course: 'ENG 3050', title: 'Technical Communication', credits: 3 },
  ]
  const props = { columns, rows, caption: 'Available courses — Winter 2027' }

  it('emits the scroll region, caption and header scopes the static example uses', () => {
    const table = mountInPage(DataTable, { props })
    const wrap = table.find('.wsu-table-wrap')

    expect(wrap.attributes('tabindex')).toBe('0')
    expect(wrap.attributes('role')).toBe('region')
    expect(wrap.attributes('aria-labelledby')).toBe(table.find('caption').attributes('id'))

    expect(table.find('table').classes()).toEqual(
      expect.arrayContaining(['wsu-table', 'wsu-table--zebra']),
    )
    table.findAll('thead th').forEach((th) => expect(th.attributes('scope')).toBe('col'))
    expect(table.findAll('tbody th[scope="row"]')).toHaveLength(3)
  })

  it('conveys sort state with aria-sort, not just an arrow', async () => {
    const table = mountInPage(DataTable, { props })
    const header = () => table.findAll('thead th')[0]

    expect(header().attributes('aria-sort')).toBe('none')

    await table.find('.wsu-table__sort').trigger('click')
    expect(header().attributes('aria-sort')).toBe('ascending')
    expect(table.findAll('tbody th')[0].text()).toBe('CSC 2110')

    await table.find('.wsu-table__sort').trigger('click')
    expect(header().attributes('aria-sort')).toBe('descending')
    expect(table.findAll('tbody th')[0].text()).toBe('MAT 2010')
  })

  it('leaves the caller data untouched when sorting', async () => {
    const table = mountInPage(DataTable, { props })
    await table.find('.wsu-table__sort').trigger('click')
    expect(rows[0].course).toBe('MAT 2010')
  })

  it('defers to the server when manual', async () => {
    const table = mountInPage(DataTable, { props: { ...props, manual: true } })
    await table.find('.wsu-table__sort').trigger('click')

    expect(table.emitted('sort')[0]).toEqual([{ key: 'course', direction: 'ascending' }])
    expect(table.findAll('tbody th')[0].text()).toBe('MAT 2010')
  })

  it('has no accessibility violations', async () => {
    expect(await auditComponent(DataTable, { props })).toHaveNoViolations()
  })
})

describe('Pagination', () => {
  it('marks the current page with aria-current and names the arrows', () => {
    const pager = mountInPage(Pagination, {
      props: { current: 2, total: 3, href: (page) => `?page=${page}` },
    })

    expect(pager.attributes('aria-label')).toBe('Pagination')
    expect(pager.find('[aria-current="page"]').text()).toBe('2')
    expect(pager.find('[aria-label="Previous page"]').exists()).toBe(true)
    expect(pager.find('[aria-label="Next page"]').exists()).toBe(true)
    pager.findAll('.wsu-pagination__link').forEach((link) => {
      expect(link.classes()).toContain('wsu-pagination__link')
    })
  })

  it('renders buttons, not hrefless anchors, for a JavaScript pager', async () => {
    const pager = mountInPage(Pagination, { props: { current: 1, total: 3 } })
    const links = pager.findAll('.wsu-pagination__link')

    links.forEach((link) => expect(link.element.tagName).toBe('BUTTON'))
    // links[0] is Previous, disabled on page 1; links[1] is page 1 itself.
    await links[2].trigger('click')
    expect(pager.emitted('change')[0]).toEqual([2])
  })

  it('hides the elision marker from assistive technology', () => {
    const pager = mountInPage(Pagination, { props: { current: 6, total: 12 } })
    const ellipsis = pager.findAll('.wsu-pagination__link').filter((n) => n.text() === '…')
    expect(ellipsis.length).toBeGreaterThan(0)
    ellipsis.forEach((node) => expect(node.attributes('aria-hidden')).toBe('true'))
  })

  it('keeps Previous and Next in the document at the edges, marked unavailable rather than removed', () => {
    const first = mountInPage(Pagination, { props: { current: 1, total: 3 } })
    const prev = first.find('[aria-label="Previous page"]')
    expect(prev.exists()).toBe(true)
    expect(prev.attributes('aria-disabled')).toBe('true')
    expect(first.find('[aria-label="Next page"]').attributes('aria-disabled')).toBeUndefined()

    const last = mountInPage(Pagination, { props: { current: 3, total: 3 } })
    const next = last.find('[aria-label="Next page"]')
    expect(next.exists()).toBe(true)
    expect(next.attributes('aria-disabled')).toBe('true')
  })

  it('keeps a real href on a disabled boundary anchor, so it stays a focusable link', () => {
    const pager = mountInPage(Pagination, {
      props: { current: 1, total: 3, href: (page) => `?page=${page}` },
    })
    const prev = pager.find('[aria-label="Previous page"]')
    expect(prev.element.tagName).toBe('A')
    expect(prev.attributes('href')).toBe('?page=1')
  })

  it('leaves focus on Next after paging to the last page, rather than dropping it to <body>', async () => {
    const pager = mountInPage(Pagination, { props: { current: 2, total: 3 } })
    const next = pager.find('[aria-label="Next page"]')
    next.element.focus()
    expect(document.activeElement).toBe(next.element)

    await next.trigger('click')
    expect(pager.emitted('change')[0]).toEqual([3])

    await pager.setProps({ current: 3 })
    expect(document.activeElement).toBe(next.element)
    expect(next.attributes('aria-disabled')).toBe('true')
  })

  it('prevents the native navigation once a change handler exists, instead of firing both', async () => {
    const pager = mountInPage(Pagination, {
      props: { current: 1, total: 3, href: (page) => `?page=${page}` },
    })
    const link = pager.find('[aria-label="Page 2"]').element
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })

    link.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(true)
    expect(pager.emitted('change')[0]).toEqual([2])
  })

  it('leaves a modified click alone so the real link can still open in a new tab', async () => {
    const pager = mountInPage(Pagination, {
      props: { current: 1, total: 3, href: (page) => `?page=${page}` },
    })
    const link = pager.find('[aria-label="Page 2"]').element
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ctrlKey: true })

    link.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(false)
    expect(pager.emitted('change')).toBeUndefined()
  })

  it('has no accessibility violations', async () => {
    expect(
      await auditComponent(Pagination, { props: { current: 2, total: 5 }, host: 'nav' }),
    ).toHaveNoViolations()
  })

  it('has no accessibility violations at either edge, with Previous or Next disabled', async () => {
    expect(
      await auditComponent(Pagination, { props: { current: 1, total: 5 }, host: 'nav' }),
    ).toHaveNoViolations()
    expect(
      await auditComponent(Pagination, { props: { current: 5, total: 5 }, host: 'nav' }),
    ).toHaveNoViolations()
  })
})

describe('Tabs', () => {
  const tabs = [
    { id: 'term', label: 'Term' },
    { id: 'catalog', label: 'Catalog' },
    { id: 'advising', label: 'Advising' },
  ]
  const slots = {
    term: '<p>Term</p>',
    catalog: '<p>Catalog</p>',
    advising: '<p>Advising</p>',
  }

  it('follows the APG tab pattern', () => {
    const wrapper = mountInPage(Tabs, { props: { tabs, modelValue: 'term' }, slots })

    // Opts out of the shared runtime's own tab wiring: Vue already owns
    // selection here, and binding both would put two handlers on one button.
    expect(wrapper.attributes('data-wsu-tabs')).toBe('component')

    expect(wrapper.find('[role="tablist"]').attributes('aria-label')).toBe('Sections')
    const buttons = wrapper.findAll('[role="tab"]')
    expect(buttons[0].attributes('aria-selected')).toBe('true')
    expect(buttons[1].attributes('aria-selected')).toBe('false')
    expect(buttons[0].classes()).toContain('wsu-tabs__tab')

    const panel = wrapper.find(`#${buttons[0].attributes('aria-controls')}`)
    expect(panel.attributes('aria-labelledby')).toBe(buttons[0].attributes('id'))
    expect(panel.classes()).toContain('wsu-tabs__panel')
  })

  it('keeps a single tab stop with a roving tabindex', () => {
    const wrapper = mountInPage(Tabs, { props: { tabs, modelValue: 'catalog' }, slots })
    const indexes = wrapper.findAll('[role="tab"]').map((t) => t.attributes('tabindex'))
    expect(indexes).toEqual(['-1', '0', '-1'])
  })

  it('moves and selects with the arrow keys, wrapping at the ends', async () => {
    const wrapper = mountInPage(Tabs, { props: { tabs, modelValue: 'term' }, slots })
    const buttons = wrapper.findAll('[role="tab"]')

    await buttons[0].trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['catalog'])

    await buttons[0].trigger('keydown', { key: 'ArrowLeft' })
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['advising'])

    await buttons[0].trigger('keydown', { key: 'End' })
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['advising'])

    await buttons[0].trigger('keydown', { key: 'Home' })
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['term'])
  })

  it('separates focus from selection when activation is manual', async () => {
    const wrapper = mountInPage(Tabs, { props: { tabs, modelValue: 'term', manual: true }, slots })
    const buttons = wrapper.findAll('[role="tab"]')

    await buttons[0].trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    await wrapper.findAll('[role="tab"]')[1].trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['catalog'])
  })

  it('hides the panels that are not selected', () => {
    const wrapper = mountInPage(Tabs, { props: { tabs, modelValue: 'term' }, slots })
    const panels = wrapper.findAll('[role="tabpanel"]')
    expect(panels[0].attributes('hidden')).toBeUndefined()
    expect(panels[1].attributes('hidden')).toBeDefined()
  })

  it('has no accessibility violations', async () => {
    expect(
      await auditComponent(Tabs, { props: { tabs, modelValue: 'term' }, slots }),
    ).toHaveNoViolations()
  })
})

describe('Carousel', () => {
  const slides = [
    { id: 'aid', label: 'Apply for financial aid' },
    { id: 'advising', label: 'Extended advising hours' },
    { id: 'fair', label: 'Career fair, February 3' },
  ]
  const carouselSlots = {
    aid: '<p>The priority deadline for Fall 2027 is March 1.</p>',
    advising: '<p>Advising is open until 7 PM on Tuesdays this month.</p>',
    fair: '<p>Meet employers from more than 40 regional companies.</p>',
  }

  it('opts out of the shared runtime and follows the tab pattern for its dots', () => {
    const wrapper = mountInPage(Carousel, { props: { slides, modelValue: 'aid', label: 'Campus highlights' }, slots: carouselSlots })

    expect(wrapper.attributes('data-wsu-carousel')).toBe('component')
    expect(wrapper.attributes('role')).toBe('region')
    expect(wrapper.attributes('aria-roledescription')).toBe('carousel')
    expect(wrapper.attributes('aria-label')).toBe('Campus highlights')

    const dots = wrapper.find('[role="tablist"]')
    expect(dots.attributes('aria-label')).toBe('Slides in Campus highlights')

    const tabs = wrapper.findAll('[role="tab"]')
    expect(tabs[0].attributes('aria-selected')).toBe('true')
    expect(tabs[1].attributes('aria-selected')).toBe('false')
    expect(tabs[0].classes()).toContain('wsu-carousel__tab')

    const panel = wrapper.find(`#${tabs[0].attributes('aria-controls')}`)
    expect(panel.attributes('aria-labelledby')).toBe(tabs[0].attributes('id'))
    expect(panel.attributes('role')).toBe('tabpanel')
    expect(panel.attributes('aria-roledescription')).toBe('slide')
  })

  it('keeps a single dot stop with a roving tabindex', () => {
    const wrapper = mountInPage(Carousel, { props: { slides, modelValue: 'advising', label: 'Campus highlights' }, slots: carouselSlots })
    const indexes = wrapper.findAll('[role="tab"]').map((t) => t.attributes('tabindex'))
    expect(indexes).toEqual(['-1', '0', '-1'])
  })

  it('moves and selects with the arrow keys, wrapping at the ends', async () => {
    const wrapper = mountInPage(Carousel, { props: { slides, modelValue: 'aid', label: 'Campus highlights' }, slots: carouselSlots })
    const tabs = wrapper.findAll('[role="tab"]')

    await tabs[0].trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['advising'])

    await tabs[0].trigger('keydown', { key: 'ArrowLeft' })
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['fair'])

    await tabs[0].trigger('keydown', { key: 'Home' })
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['aid'])

    await tabs[0].trigger('keydown', { key: 'End' })
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['fair'])
  })

  it('moves Previous and Next through the same selection the dots use', async () => {
    // Uncontrolled by design, the same as Tabs: the component only emits, so
    // each assertion applies the emitted value back as a real v-model would
    // before pressing again.
    const wrapper = mountInPage(Carousel, { props: { slides, modelValue: 'aid', label: 'Campus highlights' }, slots: carouselSlots })

    await wrapper.find('.wsu-carousel__next').trigger('click')
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['advising'])
    await wrapper.setProps({ modelValue: 'advising' })

    await wrapper.find('.wsu-carousel__prev').trigger('click')
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['aid'])
    await wrapper.setProps({ modelValue: 'aid' })

    // Previous wraps to the last slide rather than stopping at the first.
    await wrapper.find('.wsu-carousel__prev').trigger('click')
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['fair'])
  })

  it('hides the slides that are not selected', () => {
    const wrapper = mountInPage(Carousel, { props: { slides, modelValue: 'aid', label: 'Campus highlights' }, slots: carouselSlots })
    const panels = wrapper.findAll('[role="tabpanel"]')
    expect(panels[0].attributes('hidden')).toBeUndefined()
    expect(panels[1].attributes('hidden')).toBeDefined()
    expect(panels[2].attributes('hidden')).toBeDefined()
  })

  it('carries no autoplay and no pause control, because nothing here moves unattended', () => {
    const wrapper = mountInPage(Carousel, { props: { slides, modelValue: 'aid', label: 'Campus highlights' }, slots: carouselSlots })
    expect(wrapper.find('[aria-pressed]').exists()).toBe(false)
  })

  /**
   * Previous and Next keep focus on themselves, so nothing else on the page
   * tells a screen reader user the slide changed. Reported externally
   * against the deployed 2.0.7 showcase: pressing either button announces
   * nothing.
   */
  it('carries a status paragraph that starts empty and is not the whole region', () => {
    const wrapper = mountInPage(Carousel, { props: { slides, modelValue: 'aid', label: 'Campus highlights' }, slots: carouselSlots })
    const status = wrapper.find('.wsu-carousel__status')
    expect(status.exists()).toBe(true)
    expect(status.attributes('role')).toBe('status')
    expect(status.text()).toBe('')
    expect(wrapper.attributes('aria-live')).toBeUndefined()
  })

  it('announces the new slide when Next is pressed', async () => {
    const wrapper = mountInPage(Carousel, { props: { slides, modelValue: 'aid', label: 'Campus highlights' }, slots: carouselSlots })
    await wrapper.find('.wsu-carousel__next').trigger('click')
    expect(wrapper.find('.wsu-carousel__status').text()).toBe('Slide 2: Extended advising hours')
  })

  it('announces the new slide when a dot is clicked', async () => {
    const wrapper = mountInPage(Carousel, { props: { slides, modelValue: 'aid', label: 'Campus highlights' }, slots: carouselSlots })
    await wrapper.findAll('[role="tab"]')[2].trigger('click')
    expect(wrapper.find('.wsu-carousel__status').text()).toBe('Slide 3: Career fair, February 3')
  })

  it('has no accessibility violations', async () => {
    expect(
      await auditComponent(Carousel, { props: { slides, modelValue: 'aid', label: 'Campus highlights' }, slots: carouselSlots }),
    ).toHaveNoViolations()
  })
})

describe('Timeline', () => {
  const items = [
    { time: 'Jan 11', datetime: '2027-01-11', title: 'First day of class' },
    { time: 'Apr 26', datetime: '2027-04-26', title: 'Final exam' },
  ]

  it('renders an ordered list, one item per entry, with a decorative marker', () => {
    const timeline = mount(Timeline, { props: { items } })
    expect(timeline.element.tagName).toBe('OL')
    expect(timeline.classes()).toContain('wsu-timeline')

    const entries = timeline.findAll('.wsu-timeline__item')
    expect(entries).toHaveLength(2)
    expect(entries[0].find('.wsu-timeline__marker').attributes('aria-hidden')).toBe('true')
    expect(entries[0].find('time').attributes('datetime')).toBe('2027-01-11')
    expect(entries[0].find('time').text()).toBe('Jan 11')
    expect(entries[0].find('.wsu-timeline__title').text()).toBe('First day of class')
  })

  it('has no accessibility violations', async () => {
    expect(await auditComponent(Timeline, { props: { items } })).toHaveNoViolations()
  })
})

describe('Accordion', () => {
  const items = [
    { id: 'hold', summary: 'Why do I have an advising hold?', open: true },
    { id: 'closed', summary: 'Can I register for a closed section?' },
  ]
  const slots = {
    hold: '<p>First answer.</p>',
    closed: '<p>Second answer.</p>',
  }

  it('renders a native details per item, open only where asked', () => {
    const accordion = mount(Accordion, { props: { items }, slots })
    expect(accordion.classes()).toContain('wsu-accordion')

    const entries = accordion.findAll('.wsu-accordion__item')
    expect(entries).toHaveLength(2)
    expect(entries[0].element.tagName).toBe('DETAILS')
    expect(entries[0].attributes('open')).toBe('')
    expect(entries[1].attributes('open')).toBeUndefined()

    expect(entries[0].find('.wsu-accordion__summary').text()).toContain('Why do I have an advising hold?')
    expect(entries[0].find('.wsu-accordion__panel').text()).toBe('First answer.')
    expect(entries[0].find('.wsu-accordion__icon').attributes('aria-hidden')).toBe('true')
  })

  it('has no accessibility violations', async () => {
    expect(await auditComponent(Accordion, { props: { items }, slots })).toHaveNoViolations()
  })
})

describe('Chat', () => {
  const items = [
    { id: 1, from: 'received', name: 'Pat Nguyen', time: '9:14 AM', datetime: '2026-11-02T09:14', message: 'Which did you want to do?' },
    { id: 2, from: 'sent', name: 'You', time: '9:20 AM', datetime: '2026-11-02T09:20', message: 'Approve the overload, please.', status: 'Delivered' },
  ]

  it('renders an ordered list, one message per entry, sender always in real text', () => {
    const chat = mount(Chat, { props: { items, label: 'Conversation with your advisor' } })
    expect(chat.element.tagName).toBe('OL')
    expect(chat.classes()).toContain('wsu-chat')
    expect(chat.attributes('aria-live')).toBe('polite')
    expect(chat.attributes('aria-label')).toBe('Conversation with your advisor')

    const entries = chat.findAll('.wsu-chat__message')
    expect(entries).toHaveLength(2)
    expect(entries[0].element.tagName).toBe('LI')
    expect(entries[0].classes()).not.toContain('wsu-chat__message--sent')
    expect(entries[1].classes()).toContain('wsu-chat__message--sent')

    expect(entries[0].find('.wsu-chat__name').text()).toBe('Pat Nguyen')
    expect(entries[0].find('time').attributes('datetime')).toBe('2026-11-02T09:14')
    expect(entries[0].find('.wsu-chat__bubble').text()).toBe('Which did you want to do?')
    expect(entries[1].find('.wsu-chat__status').text()).toBe('Delivered')
    expect(entries[0].find('.wsu-chat__status').exists()).toBe(false)
  })

  it('has no accessibility violations', async () => {
    expect(await auditComponent(Chat, { props: { items, label: 'Conversation with your advisor' } })).toHaveNoViolations()
  })
})

describe('CodeBlock', () => {
  const props = { code: 'npm install @waynestate/wayne-ui-vue', lang: 'bash', label: 'install command' }

  it('renders the source in a real <code>, and every result state present but hidden except the idle one', () => {
    const block = mount(CodeBlock, { props })
    expect(block.classes()).toContain('wsu-codeblock')
    expect(block.attributes('data-wsu-codeblock')).toBe('')
    expect(block.attributes('data-wsu-codeblock-label')).toBe('install command')

    expect(block.find('.wsu-codeblock__lang').text()).toBe('bash')
    expect(block.find('code.wsu-codeblock__code').text()).toBe(props.code)

    // A line longer than the box scrolls horizontally, and a scrollable
    // region with nothing focusable inside it (no link or button in a code
    // sample) is otherwise unreachable by keyboard.
    const pre = block.find('pre.wsu-codeblock__pre')
    expect(pre.attributes('tabindex')).toBe('0')
    expect(pre.attributes('role')).toBe('region')
    expect(pre.attributes('aria-label')).toBe('install command')

    const button = block.find('[data-wsu-codeblock-copy]')
    expect(button.element.tagName).toBe('BUTTON')
    expect(button.attributes('type')).toBe('button')

    const states = block.findAll('[data-wsu-codeblock-state]')
    expect(states).toHaveLength(3)
    expect(states[0].attributes('data-wsu-codeblock-state')).toBe('idle')
    expect(states[0].attributes('hidden')).toBeUndefined()
    expect(states[1].attributes('hidden')).toBe('')
    expect(states[2].attributes('hidden')).toBe('')

    expect(block.find('[data-wsu-codeblock-status]').attributes('role')).toBe('status')
  })

  it('renders no language label when none is given', () => {
    const block = mount(CodeBlock, { props: { code: 'echo hi' } })
    expect(block.find('.wsu-codeblock__lang').exists()).toBe(false)
  })

  it('carries no script of its own: the copy button does nothing until the shared runtime binds it', async () => {
    const block = mount(CodeBlock, { props })
    await block.find('[data-wsu-codeblock-copy]').trigger('click')
    // Still idle: nothing here listens for the click. codeblock-runtime.test.js
    // covers the runtime that does.
    expect(block.find('[data-wsu-codeblock-state="idle"]').attributes('hidden')).toBeUndefined()
  })

  it('has no accessibility violations', async () => {
    expect(await auditComponent(CodeBlock, { props })).toHaveNoViolations()
  })
})

describe('Browser', () => {
  it('hides the whole toolbar, since it names nothing the application controls', () => {
    const browser = mount(Browser, {
      props: { url: 'reg.wayne.edu/schedule' },
      slots: { default: '<p>Winter 2027</p>' },
    })
    expect(browser.classes()).toContain('wsu-browser')

    const bar = browser.find('.wsu-browser__bar')
    expect(bar.attributes('aria-hidden')).toBe('true')
    expect(bar.find('.wsu-browser__url').text()).toBe('reg.wayne.edu/schedule')
    expect(browser.find('.wsu-browser__content').text()).toContain('Winter 2027')
  })

  it('renders a bare bar when no address is given', () => {
    const browser = mount(Browser)
    expect(browser.find('.wsu-browser__url').exists()).toBe(false)
  })

  it('carries the bordered modifier when asked', () => {
    const browser = mount(Browser, { props: { bordered: true } })
    expect(browser.classes()).toContain('wsu-browser--bordered')
  })

  it('carries a color variant modifier, and drops an unknown one', () => {
    expect(mount(Browser, { props: { variant: 'danger' } }).classes()).toContain('wsu-browser--danger')
    expect(mount(Browser, { props: { variant: 'not-a-real-color' } }).classes()).not.toContain(
      'wsu-browser--not-a-real-color',
    )
  })

  it('has no accessibility violations', async () => {
    expect(
      await auditComponent(Browser, { props: { url: 'reg.wayne.edu/schedule' }, slots: { default: '<p>Winter 2027</p>' } }),
    ).toHaveNoViolations()
  })

  it('has no accessibility violations bordered and colored', async () => {
    expect(
      await auditComponent(Browser, {
        props: { url: 'reg.wayne.edu/schedule', bordered: true, variant: 'brand' },
        slots: { default: '<p>Winter 2027</p>' },
      }),
    ).toHaveNoViolations()
  })
})

describe('Window', () => {
  it('hides the dots but keeps a given title in reading order', () => {
    const window_ = mount(Window, {
      props: { title: 'ee6515.ics' },
      slots: { default: '<p>Registration closes 8 November.</p>' },
    })
    expect(window_.classes()).toContain('wsu-window')
    expect(window_.find('.wsu-window__dots').attributes('aria-hidden')).toBe('true')

    const title = window_.find('.wsu-window__title')
    expect(title.attributes('aria-hidden')).toBeUndefined()
    expect(title.text()).toBe('ee6515.ics')
    expect(window_.find('.wsu-window__content').text()).toContain('Registration closes 8 November.')
  })

  it('renders a bare bar when no title is given', () => {
    const window_ = mount(Window)
    expect(window_.find('.wsu-window__title').exists()).toBe(false)
  })

  it('carries the bordered modifier when asked', () => {
    const window_ = mount(Window, { props: { bordered: true } })
    expect(window_.classes()).toContain('wsu-window--bordered')
  })

  it('carries a color variant modifier, and drops an unknown one', () => {
    expect(mount(Window, { props: { variant: 'success' } }).classes()).toContain('wsu-window--success')
    expect(mount(Window, { props: { variant: 'not-a-real-color' } }).classes()).not.toContain(
      'wsu-window--not-a-real-color',
    )
  })

  it('has no accessibility violations', async () => {
    expect(
      await auditComponent(Window, { props: { title: 'ee6515.ics' }, slots: { default: '<p>Content</p>' } }),
    ).toHaveNoViolations()
  })

  it('has no accessibility violations bordered and colored', async () => {
    expect(
      await auditComponent(Window, {
        props: { title: 'ee6515.ics', bordered: true, variant: 'accent' },
        slots: { default: '<p>Content</p>' },
      }),
    ).toHaveNoViolations()
  })
})

describe('Phone', () => {
  it('labels the frame itself rather than hiding it, since the shape is the information', () => {
    const phone = mount(Phone, { slots: { default: '<p>Next class: CSC 2110 at 10:30</p>' } })
    expect(phone.classes()).toContain('wsu-phone')
    expect(phone.attributes('role')).toBe('group')
    expect(phone.attributes('aria-label')).toBe('Phone preview')
    expect(phone.find('.wsu-phone__notch').attributes('aria-hidden')).toBe('true')
    expect(phone.find('.wsu-phone__screen').text()).toContain('Next class: CSC 2110 at 10:30')
  })

  it('carries a color variant on the case and the notch, and drops an unknown one', () => {
    const phone = mount(Phone, { props: { variant: 'accent' } })
    expect(phone.classes()).toContain('wsu-phone--accent')
    expect(mount(Phone, { props: { variant: 'not-a-real-color' } }).classes()).not.toContain(
      'wsu-phone--not-a-real-color',
    )
  })

  it('has no accessibility violations', async () => {
    expect(await auditComponent(Phone, { slots: { default: '<p>Content</p>' } })).toHaveNoViolations()
  })

  it('has no accessibility violations with a color variant', async () => {
    expect(
      await auditComponent(Phone, { props: { variant: 'success' }, slots: { default: '<p>Content</p>' } }),
    ).toHaveNoViolations()
  })
})

describe('Terminal', () => {
  const lines = [
    { prompt: '$', text: 'curl -O webcal://calendar.wayne.edu/registration/ee6515.ics' },
    { prompt: '>', text: 'Done.' },
  ]

  it('renders each line as a real code element with an aria-hidden, unselectable prompt', () => {
    const terminal = mount(Terminal, { props: { lines, label: 'Subscribing to the calendar feed' } })
    expect(terminal.element.tagName).toBe('PRE')
    expect(terminal.classes()).toContain('wsu-terminal')
    expect(terminal.attributes('tabindex')).toBe('0')
    expect(terminal.attributes('role')).toBe('region')
    expect(terminal.attributes('aria-label')).toBe('Subscribing to the calendar feed')

    const rendered = terminal.findAll('.wsu-terminal__line')
    expect(rendered).toHaveLength(2)
    expect(rendered[0].element.tagName).toBe('CODE')

    const prompt = rendered[0].find('.wsu-terminal__prompt')
    expect(prompt.attributes('aria-hidden')).toBe('true')
    expect(prompt.text()).toBe('$')
    expect(rendered[0].text()).toBe('$curl -O webcal://calendar.wayne.edu/registration/ee6515.ics')
  })

  it('renders a continuation line with no prompt at all', () => {
    const terminal = mount(Terminal, { props: { lines: [{ text: 'still running' }] } })
    expect(terminal.find('.wsu-terminal__prompt').exists()).toBe(false)
    expect(terminal.find('.wsu-terminal__line').text()).toBe('still running')
  })

  it('carries no copy button: a transcript is not code to take away', () => {
    const terminal = mount(Terminal, { props: { lines } })
    expect(terminal.find('button').exists()).toBe(false)
  })

  it('marks the line an example is about with the highlight modifier', () => {
    const terminal = mount(Terminal, {
      props: { lines: [{ prompt: '$', text: 'npm run build' }, { prompt: '>', text: 'Error!', highlight: true }] },
    })
    const rendered = terminal.findAll('.wsu-terminal__line')
    expect(rendered[0].classes()).not.toContain('wsu-terminal__line--highlight')
    expect(rendered[1].classes()).toContain('wsu-terminal__line--highlight')
  })

  it('carries the nowrap modifier so a long line scrolls instead of wrapping', () => {
    const terminal = mount(Terminal, { props: { lines, nowrap: true } })
    expect(terminal.classes()).toContain('wsu-terminal--nowrap')
  })

  it('carries a color variant modifier, and drops an unknown one', () => {
    expect(mount(Terminal, { props: { lines, variant: 'brand' } }).classes()).toContain('wsu-terminal--brand')
    expect(
      mount(Terminal, { props: { lines, variant: 'not-a-real-color' } }).classes(),
    ).not.toContain('wsu-terminal--not-a-real-color')
  })

  it('has no accessibility violations', async () => {
    expect(await auditComponent(Terminal, { props: { lines, label: 'Subscribing to the calendar feed' } })).toHaveNoViolations()
  })

  it('has no accessibility violations with a color variant', async () => {
    expect(
      await auditComponent(Terminal, { props: { lines, variant: 'danger', label: 'Build output' } }),
    ).toHaveNoViolations()
  })

  it('has no accessibility violations with a highlighted line and nowrap', async () => {
    const highlighted = [
      { prompt: '$', text: 'npm run build' },
      { prompt: '>', text: 'Error!', highlight: true },
    ]
    expect(await auditComponent(Terminal, { props: { lines: highlighted, nowrap: true } })).toHaveNoViolations()
  })
})

describe('Countdown', () => {
  const props = { target: '2027-11-08T23:59:00-05:00', label: 'Registration closes in', subject: 'Registration' }

  it('renders the hooks the shared runtime binds to, and no script of its own', () => {
    const countdown = mount(Countdown, { props })
    expect(countdown.classes()).toContain('wsu-countdown')
    expect(countdown.attributes('data-wsu-countdown')).toBe('')
    expect(countdown.attributes('data-wsu-countdown-target')).toBe(props.target)
    expect(countdown.attributes('data-wsu-countdown-label')).toBe('Registration')

    expect(countdown.find('.wsu-countdown__label').text()).toBe('Registration closes in')

    const time = countdown.find('time.wsu-countdown__value')
    expect(time.attributes('role')).toBe('timer')
    expect(time.attributes('aria-live')).toBe('off')
    expect(time.attributes('aria-labelledby')).toBe(countdown.find('.wsu-countdown__label').attributes('id'))

    // The digits are the shared runtime's to write; countdown-runtime.test.js
    // covers the ticking. This only asserts the hooks it writes into exist.
    expect(countdown.find('[data-wsu-countdown-days]').exists()).toBe(true)
    expect(countdown.find('[data-wsu-countdown-hours]').exists()).toBe(true)
    expect(countdown.find('[data-wsu-countdown-minutes]').exists()).toBe(true)
    expect(countdown.find('[data-wsu-countdown-seconds]').exists()).toBe(true)

    const button = countdown.find('[data-wsu-countdown-pause]')
    expect(button.element.tagName).toBe('BUTTON')
    expect(button.attributes('aria-pressed')).toBe('false')
    expect(countdown.find('[data-wsu-countdown-pause-state="running"]').attributes('hidden')).toBeUndefined()
    expect(countdown.find('[data-wsu-countdown-pause-state="paused"]').attributes('hidden')).toBe('')

    expect(countdown.find('[data-wsu-countdown-status]').attributes('role')).toBe('status')
  })

  it('has no accessibility violations', async () => {
    expect(await auditComponent(Countdown, { props })).toHaveNoViolations()
  })
})

describe('TextRotate', () => {
  const props = {
    label: 'Announcements',
    items: ['2 seats just opened in CSC 2110.', 'Advising hours are extended through Friday.'],
  }

  it('renders every item, always, with only the first marked active', () => {
    const rotator = mount(TextRotate, { props })
    expect(rotator.classes()).toContain('wsu-rotator')
    expect(rotator.attributes('data-wsu-rotate')).toBe('')

    const list = rotator.find('.wsu-rotator__list')
    expect(list.attributes('aria-labelledby')).toBe(rotator.find('.wsu-rotator__label').attributes('id'))

    const items = rotator.findAll('.wsu-rotator__item')
    expect(items).toHaveLength(2)
    expect(items[0].attributes('data-wsu-rotate-active')).toBe('')
    expect(items[1].attributes('data-wsu-rotate-active')).toBeUndefined()
    expect(items[1].text()).toBe(props.items[1])

    const button = rotator.find('[data-wsu-rotate-pause]')
    expect(button.element.tagName).toBe('BUTTON')
    expect(button.attributes('aria-pressed')).toBe('false')
  })

  it('has no accessibility violations', async () => {
    expect(await auditComponent(TextRotate, { props })).toHaveNoViolations()
  })
})

describe('Dialog', () => {
  const props = { title: 'Confirm registration', open: true }
  const slots = { default: '<p>Register for 4 credits?</p>' }

  it('is a native dialog labeled by its heading', async () => {
    const wrapper = mountInPage(Dialog, { props, slots })
    await nextTick()

    const dialog = wrapper.find('dialog')
    expect(dialog.classes()).toContain('wsu-dialog')
    expect(dialog.attributes('aria-labelledby')).toBe(wrapper.find('h2').attributes('id'))
    expect(wrapper.find('.wsu-dialog__header').exists()).toBe(true)
    expect(dialog.element.open).toBe(true)
  })

  it('closes on its own button and reports it', async () => {
    const wrapper = mountInPage(Dialog, { props, slots })
    await nextTick()

    await wrapper.find('.wsu-dialog__header button').trigger('click')
    expect(wrapper.emitted('update:open').at(-1)).toEqual([false])
    expect(wrapper.find('dialog').element.open).toBe(false)
  })

  it('omits the close button when dismissal is refused', () => {
    const wrapper = mountInPage(Dialog, { props: { ...props, dismissible: false }, slots })
    expect(wrapper.find('.wsu-dialog__header button').exists()).toBe(false)
  })

  it('has no accessibility violations', async () => {
    expect(
      await auditComponent(Dialog, {
        props,
        slots: { ...slots, footer: '<button type="button">Confirm</button>' },
        host: 'div',
      }),
    ).toHaveNoViolations()
  })
})

describe('Toasts', () => {
  beforeEach(() => useToasts().clear())

  it('announces a failure assertively and everything else politely', () => {
    expect(mount(Toast, { props: { variant: 'success' } }).attributes('role')).toBe('status')
    expect(mount(Toast, { props: { variant: 'danger' } }).attributes('role')).toBe('alert')
  })

  it('states the severity in text and offers a named dismiss control', () => {
    const toast = mount(Toast, { props: { variant: 'danger', message: 'Could not save.' } })
    expect(toast.classes()).toContain('wsu-toast')
    expect(toast.text()).toContain('Error:')
    expect(toast.find('button .wsu-sr-only').text()).toBe('Dismiss notification')
  })

  it('renders the queue into a named region', async () => {
    const region = mountInPage(Toasts)
    pushToast({ message: 'Saved', variant: 'success', duration: 0 })
    await nextTick()

    expect(region.classes()).toContain('wsu-toasts')
    expect(region.attributes('role')).toBe('region')
    expect(region.attributes('aria-label')).toBe('Notifications')
    expect(region.findAll('.wsu-toast')).toHaveLength(1)
  })

  it('lets a toast be pinned open, so nothing vanishes mid-read', async () => {
    const region = mountInPage(Toasts)
    const id = pushToast({ message: 'Pinned', duration: 0 })
    await nextTick()
    expect(region.findAll('.wsu-toast')).toHaveLength(1)

    // The node stays in the document until its leave transition has run — that
    // is the exit animation, not a leak.
    useToasts().dismiss(id)
    await nextTick()
    await flushTransitions()
    expect(region.findAll('.wsu-toast')).toHaveLength(0)
  })

  it('has no accessibility violations', async () => {
    pushToast({ title: 'Saved', message: 'Your plan was saved.', duration: 0 })
    expect(await auditComponent(Toasts, { host: 'div' })).toHaveNoViolations()
  })
})
