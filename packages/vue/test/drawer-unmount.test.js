/**
 * An open drawer whose markup goes away before anyone closes it.
 *
 * Opening the drawer inerts every sibling at every level from the drawer up to
 * <body>. A Vue or Inertia application mounts into one element of <body>, so
 * the things beside that element (a toast region, a skip link, a dialog portal,
 * Inertia's progress bar) are inerted too. Below the breakpoint the drawer's
 * links are how a person leaves the page, and an Inertia visit unmounts the
 * shell without going through the trigger, Escape, the backdrop or the
 * breakpoint, the only four routes to close(). Everything outside the app
 * stayed inert on the page that arrived: rendered, and answering neither
 * pointer nor keyboard.
 *
 * Covered three ways: the shell unmounting, a Sidebar unmounting on its own,
 * and the non-Vue path, where markup is swapped out from under the runtime and
 * init() runs again for the page that arrives.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import { init } from '@waynestate/wayne-ui-css/theme'
import AppShell from '../src/components/AppShell.vue'
import AppBar from '../src/components/AppBar.vue'
import Sidebar from '../src/components/Sidebar.vue'

/** Body-level siblings of the application's mount point. */
const PAGE = `
  <a class="wsu-skip-link" href="#main" id="outside-skip">Skip to main content</a>
  <div id="app"></div>
  <section class="wsu-toasts" id="outside-toasts" aria-label="Notifications">
    <button type="button" id="outside-dismiss">Dismiss</button>
  </section>`

const toggle = () => document.querySelector('[data-wsu-drawer-toggle]')
const outside = () => [
  document.getElementById('outside-skip'),
  document.getElementById('outside-toasts'),
]
const inertNodes = () => [...document.querySelectorAll('[inert]')]
const page = document.documentElement

const Shell = {
  render: () =>
    h(AppShell, null, {
      bar: () => h(AppBar, { name: 'Registration', drawer: 'app-sidebar' }),
      sidebar: () =>
        h(Sidebar, { id: 'app-sidebar' }, { default: () => h('a', { href: '#term' }, 'Term') }),
      default: () => h('p', 'Content'),
    }),
}

beforeEach(() => {
  document.body.innerHTML = PAGE
})

afterEach(() => {
  page.style.overflow = ''
  page.style.paddingInlineEnd = ''
  delete page.dataset.wsuScrollLocked
})

describe('a drawer open when its shell unmounts', () => {
  it('inerts the siblings of the app mount point while it is open', () => {
    const wrapper = mount(Shell, { attachTo: '#app' })
    toggle().click()

    expect(toggle().getAttribute('aria-expanded')).toBe('true')
    // The precondition for the bug: these live outside the Vue app, so
    // nothing Vue tears down will take their inert attribute with it.
    outside().forEach((el) => expect(el.hasAttribute('inert')).toBe(true))
    wrapper.unmount()
  })

  it('releases the inert state and the scroll lock when the shell unmounts mid-open', () => {
    const wrapper = mount(Shell, { attachTo: '#app' })
    toggle().click()
    expect(page.style.overflow).toBe('hidden')

    // What an Inertia visit from a drawer link does to a per-page layout.
    wrapper.unmount()

    expect(inertNodes()).toEqual([])
    expect(page.style.overflow).toBe('')
    expect(page.dataset.wsuScrollLocked).toBeUndefined()
  })

  it('leaves the page operable once the shell has gone', () => {
    const wrapper = mount(Shell, { attachTo: '#app' })
    toggle().click()
    wrapper.unmount()

    // Escape on the next page must not reach back into a drawer that no
    // longer exists and re-run its cleanup over whatever is there now.
    document.getElementById('outside-skip').setAttribute('inert', '')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(document.getElementById('outside-skip').hasAttribute('inert')).toBe(true)
  })

  it('opens and closes normally in a shell mounted after one was torn down open', () => {
    // The first shell goes away open, then the next page's shell mounts in
    // the same place, the way an Inertia visit replaces a per-page layout.
    const first = mount(Shell, { attachTo: '#app' })
    toggle().click()
    first.unmount()
    const wrapper = mount(Shell, { attachTo: '#app' })

    expect(inertNodes()).toEqual([])
    toggle().click()
    expect(toggle().getAttribute('aria-expanded')).toBe('true')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(inertNodes()).toEqual([])
    wrapper.unmount()
  })
})

describe('a Sidebar unmounted on its own while open', () => {
  it('releases what its drawer inerted', async () => {
    const show = ref(true)
    const Page = defineComponent({
      setup: () => () =>
        h('div', [
          h(AppBar, { name: 'Registration', drawer: 'app-sidebar' }),
          show.value ? h(Sidebar, { id: 'app-sidebar' }) : null,
          h('main', { id: 'main' }, 'Content'),
        ]),
    })
    const wrapper = mount(Page, { attachTo: '#app' })
    init(document)
    toggle().click()
    expect(inertNodes().length).toBeGreaterThan(0)

    show.value = false
    await wrapper.vm.$nextTick()

    expect(inertNodes()).toEqual([])
    expect(page.style.overflow).toBe('')
    wrapper.unmount()
  })
})

describe('markup swapped out from under an open drawer, no component involved', () => {
  it('is released by the next init() pass', () => {
    document.getElementById('app').innerHTML = `
      <header class="wsu-app-bar">
        <button type="button" data-wsu-drawer-toggle="app-sidebar">Open navigation menu</button>
      </header>
      <div class="wsu-drawer-backdrop" data-wsu-drawer-backdrop="app-sidebar" hidden></div>
      <nav class="wsu-sidebar" id="app-sidebar" aria-label="Sections" hidden tabindex="-1">
        <a href="#term">Term</a>
      </nav>
      <main id="main">Content</main>`
    init(document)
    toggle().click()
    outside().forEach((el) => expect(el.hasAttribute('inert')).toBe(true))

    // A Turbo, Livewire or htmx swap: new markup, then init() for it.
    document.getElementById('app').innerHTML = '<main id="main">Next page</main>'
    init(document)

    expect(inertNodes()).toEqual([])
    expect(page.style.overflow).toBe('')
  })
})
