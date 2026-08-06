/**
 * Tab wraparound inside an open drawer, adjudicated rather than assumed.
 *
 * Two earlier passes disagreed about the same measurement. One found that
 * pressing Tab past the drawer's last focusable element sends
 * `document.activeElement` to `document.body` for one press, self-correcting
 * the next, and read this as a defect: the guide's own checklist says "focus
 * must stay inside it." An earlier pass had found the identical thing and
 * called it the expected shape of an `inert` focus scope in headless
 * Chromium, reasoning that a real windowed browser would send focus
 * somewhere else (the address bar) instead, which would be no better but was
 * also never measured.
 *
 * It was measured directly for this fix, per keystroke rather than only at
 * the end of a long run, in both headless and headed real Chromium, in both
 * directions, against `apps/examples/static-html`: headless drops to `body`
 * on every single cycle; a real, windowed Chromium does the same thing
 * intermittently, roughly one press in ten across repeated runs, not zero.
 * The earlier pass's mechanism (`inert` alone provides no wraparound) was
 * right; its conclusion that a real browser would not show it was not. Focus
 * is never actually stuck either way: the next Tab always re-enters the
 * drawer, so this was never a keyboard trap under WCAG 2.1.2. It is a real,
 * if self-correcting, focus order gap under 2.4.3, and real in a windowed
 * browser, which is why it is fixed here rather than left as a harness
 * artifact.
 *
 * jsdom implements no sequential focus navigation of its own, so nothing
 * here presses Tab and expects the browser to move focus: it dispatches the
 * keydown `openDrawer()` actually listens for and asserts what that handler
 * itself does at the boundary, in both directions, with no such event
 * firing anywhere except right at the boundary.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { init } from '@waynestate/wayne-ui-css/theme'

const SHELL = `
  <div class="wsu-shell">
    <header class="wsu-app-bar">
      <button type="button" data-wsu-drawer-toggle="app-sidebar">Open navigation menu</button>
    </header>
    <div class="wsu-shell__body">
      <div class="wsu-drawer-backdrop" data-wsu-drawer-backdrop="app-sidebar" hidden></div>
      <nav class="wsu-sidebar" id="app-sidebar" aria-label="Sections" hidden tabindex="-1">
        <button type="button" data-wsu-drawer-close>Close navigation menu</button>
        <a href="#term">Term</a>
        <a href="#catalog">Catalog</a>
        <a href="#advising">Advising</a>
      </nav>
      <main id="main"><button type="button" id="in-page">Add course</button></main>
    </div>
  </div>`

const toggle = () => document.querySelector('[data-wsu-drawer-toggle]')
const closeButton = () => document.querySelector('[data-wsu-drawer-close]')
const links = () => [...document.querySelectorAll('#app-sidebar a')]

function tab({ shiftKey = false } = {}) {
  const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true })
  document.dispatchEvent(event)
  return event
}

beforeEach(() => {
  document.body.innerHTML = SHELL
  init(document)
  toggle().click()
})

afterEach(() => {
  document.documentElement.style.overflow = ''
  document.documentElement.style.paddingInlineEnd = ''
})

describe('Tab at the boundary of an open drawer', () => {
  it('wraps forward from the last focusable element to the first, rather than leaving the drawer', () => {
    const last = links()[links().length - 1]
    last.focus()
    expect(document.activeElement).toBe(last)

    const event = tab()

    expect(document.activeElement).toBe(closeButton())
    // The browser's own Tab handling must not also run: nothing here relies
    // on native sequential focus navigation, which jsdom has none of anyway.
    expect(event.defaultPrevented).toBe(true)
  })

  it('wraps backward from the first focusable element to the last, rather than leaving the drawer', () => {
    closeButton().focus()
    expect(document.activeElement).toBe(closeButton())

    const event = tab({ shiftKey: true })

    const last = links()[links().length - 1]
    expect(document.activeElement).toBe(last)
    expect(event.defaultPrevented).toBe(true)
  })

  it('does nothing at every press that is not at a boundary, leaving native Tab handling alone', () => {
    const [first, second] = links()
    first.focus()

    const event = tab()

    // Not a boundary: the handler must not have intervened, so the browser's
    // own Tab handling is exactly what would move focus next, and did not
    // happen here at all since jsdom has none.
    expect(event.defaultPrevented).toBe(false)
    expect(document.activeElement).not.toBe(second)
    expect(document.activeElement).toBe(first)
  })

  it('recomputes the boundary on every press, so a drawer whose content changed while open still wraps correctly', () => {
    const extra = document.createElement('a')
    extra.href = '#extra'
    extra.textContent = 'Extra'
    document.getElementById('app-sidebar').append(extra)

    extra.focus()
    tab()

    expect(document.activeElement).toBe(closeButton())
  })

  it('still closes on Escape and returns focus to the toggle, unaffected by the Tab handler', () => {
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    document.dispatchEvent(event)

    expect(toggle().getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(toggle())
  })
})
