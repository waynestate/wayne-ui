/**
 * What happens to an open drawer when the layout changes underneath it.
 *
 * An open drawer inerts everything that is not the drawer. Above the breakpoint
 * the sidebar docks and the trigger becomes display:none, so an open drawer at
 * the moment of crossing left every inert attribute exactly where it was, with
 * nothing on the page able to remove them. The result rendered completely
 * normally and answered neither pointer nor keyboard, and was absent from the
 * accessibility tree. Nothing on screen suggested anything was wrong.
 *
 * A viewport crosses that line by being resized, by a device rotating, and by
 * zooming back out from 400%, so this was reachable by ordinary use rather than
 * by anything exotic. It was found on the Blade app and on both Vue apps
 * independently, which is what a defect in shared behavior looks like.
 *
 * The shared setup stubs matchMedia with a listener that never fires, which is
 * right for every other test and useless here, so this file installs one it can
 * drive and puts the original back afterwards.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { init } from '@waynestate/wayne-ui-css/theme'

const SHELL = `
  <div class="wsu-shell">
    <div class="wsu-env-ribbon">Staging</div>
    <header class="wsu-app-bar">
      <button type="button" data-wsu-drawer-toggle="app-sidebar">Open navigation menu</button>
    </header>
    <div class="wsu-shell__body">
      <div class="wsu-drawer-backdrop" data-wsu-drawer-backdrop="app-sidebar" hidden></div>
      <nav class="wsu-sidebar" id="app-sidebar" aria-label="Sections" hidden tabindex="-1">
        <button type="button" data-wsu-drawer-close>Close navigation menu</button>
        <a href="#term">Term</a>
      </nav>
      <main id="main"><button type="button" id="in-page">Add course</button></main>
    </div>
    <footer><a href="#privacy">Privacy</a></footer>
  </div>`

const original = globalThis.matchMedia
let fire
const widen = () => fire(true)
const narrow = () => fire(false)

/**
 * @param {boolean} initialMatches what the query reports before any crossing,
 *   i.e. which side of the breakpoint the layout "loads" on for this test.
 */
function driveableMedia(initialMatches = false) {
  const listeners = []
  globalThis.matchMedia = (media) => ({
    media,
    matches: initialMatches,
    onchange: null,
    addEventListener: (type, fn) => { if (type === 'change') listeners.push(fn) },
    removeEventListener: () => {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })
  globalThis.window.matchMedia = globalThis.matchMedia
  return (matches) => listeners.forEach((fn) => fn({ matches }))
}

const toggle = () => document.querySelector('[data-wsu-drawer-toggle]')
const drawer = () => document.getElementById('app-sidebar')
const backdrop = () => document.querySelector('.wsu-drawer-backdrop')
const inertNodes = () => [...document.querySelectorAll('[inert]')].map((el) => el.tagName)

describe('an open drawer when the layout crosses the breakpoint', () => {
  beforeEach(() => {
    document.body.innerHTML = SHELL
    fire = driveableMedia()
    init(document)
  })

  afterEach(() => {
    globalThis.matchMedia = original
    globalThis.window.matchMedia = original
    document.documentElement.style.overflow = ''
    document.documentElement.style.paddingInlineEnd = ''
  })

  it('inerts the rest of the page while it is open', () => {
    toggle().click()
    // The whole ancestor chain, not just the children of body: the drawer sits
    // inside the shell beside main, so marking body's children alone would
    // leave the bar and the page reachable behind the overlay.
    expect(inertNodes()).toEqual(expect.arrayContaining(['DIV', 'HEADER', 'MAIN', 'FOOTER']))
  })

  it('releases the page when the sidebar docks, and leaves it visible rather than hidden', () => {
    toggle().click()
    expect(inertNodes().length).toBeGreaterThan(0)

    widen()

    // This is the whole point. Nothing may be left inert, because above the
    // breakpoint there is no control left that could clear it.
    expect(inertNodes()).toEqual([])
    // Docked means visible, not closed: `hidden` must come off rather than
    // being left on for a stylesheet to override, which is exactly the
    // attribute a consumer's own `[hidden] { display: none !important }`
    // reset (Tailwind's preflight, present in every Vite-based Laravel
    // application) can never lose to. See initDrawers.
    expect(drawer().hidden).toBe(false)
    expect(backdrop().hidden).toBe(true)
    expect(toggle().getAttribute('aria-expanded')).toBe('false')
  })

  it('leaves the page operable after the crossing', () => {
    toggle().click()
    widen()

    // A dead page passes any assertion about markup, so check the thing the
    // user actually cares about: a control answers.
    let fired = 0
    const button = document.getElementById('in-page')
    button.addEventListener('click', () => { fired += 1 })
    button.click()
    expect(fired).toBe(1)

    button.focus()
    expect(document.activeElement).toBe(button)
  })

  it('does not chase focus into a trigger that is no longer displayed', () => {
    toggle().click()
    widen()
    // The trigger is display:none above the breakpoint, so restoring focus to
    // it would put focus nowhere. Anything but the trigger is acceptable.
    expect(document.activeElement).not.toBe(toggle())
  })

  it('holds the page still while the drawer is over it, and lets go after', () => {
    const before = document.documentElement.style.overflow
    toggle().click()
    expect(document.documentElement.style.overflow).toBe('hidden')

    toggle().click()
    expect(document.documentElement.style.overflow).toBe(before)
  })

  it('releases the scroll lock when the breakpoint closes it too', () => {
    toggle().click()
    widen()
    expect(document.documentElement.style.overflow).not.toBe('hidden')
  })

  /**
   * A client-side navigation destroys the drawer while it is still open, so
   * nothing the drawer listens to ever fires and the page it left behind keeps
   * the scroll lock. The page that arrives cannot be scrolled at all, and below
   * the breakpoint the links inside the drawer are the only way to reach the
   * rest of the site, so using the navigation normally was the way to break it.
   * There is no Escape on a touch device, which left a reload as the only exit.
   */
  it('lets go of a lock whose drawer was navigated away from', () => {
    toggle().click()
    expect(document.documentElement.style.overflow).toBe('hidden')

    // What a client-side navigation does: the old markup goes, new markup
    // arrives, and the runtime wires the new page up.
    document.body.innerHTML = SHELL
    fire = driveableMedia()
    init(document)

    expect(document.documentElement.style.overflow).not.toBe('hidden')
    expect(document.documentElement.dataset.wsuScrollLocked).toBeUndefined()
  })

  it('leaves a lock alone while its drawer is still open', () => {
    toggle().click()
    // A second pass over the same page, which is what a component mounting
    // inside an already wired document does. The drawer is still open, so the
    // lock is still wanted.
    init(document)
    expect(document.documentElement.style.overflow).toBe('hidden')
    expect(toggle().getAttribute('aria-expanded')).toBe('true')
  })

  it('docks the sidebar on a crossing where nothing was open, without disturbing anything else', () => {
    // The listener fires on every crossing, including ones where no drawer is
    // open, and must not touch anything it did not open in the first place.
    widen()
    expect(inertNodes()).toEqual([])
    expect(document.documentElement.style.overflow).not.toBe('hidden')
    expect(toggle().getAttribute('aria-expanded')).toBe('false')
    // It does still have a job on this crossing: the sidebar loaded `hidden`,
    // the closed-drawer state, and docking has to clear that whether or not
    // anyone ever opened the overlay.
    expect(drawer().hidden).toBe(false)
  })

  it('closes the sidebar again when the layout narrows back below the breakpoint', () => {
    widen()
    expect(drawer().hidden).toBe(false)

    narrow()
    expect(drawer().hidden).toBe(true)
  })
})

describe('the sidebar when the layout already loads docked', () => {
  beforeEach(() => {
    document.body.innerHTML = SHELL
  })

  afterEach(() => {
    globalThis.matchMedia = original
    globalThis.window.matchMedia = original
  })

  it('removes `hidden` immediately, with no resize needed', () => {
    // The server has no way to know the viewport, so the markup always
    // starts `hidden`, the closed-drawer state. A page that loads straight
    // into the docked width must not wait for a crossing event that will
    // never come to correct that.
    driveableMedia(true)
    init(document)

    expect(drawer().hidden).toBe(false)
  })
})
