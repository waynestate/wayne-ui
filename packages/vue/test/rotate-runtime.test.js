/**
 * The rotator, in the shared runtime.
 *
 * The timing carries no logic in any of the four consumer paths; it lives
 * once in @waynestate/wayne-ui-css/theme and every path loads the same
 * module. Lives in the Vue package for the same reason
 * codeblock-runtime.test.js does: Vue imports the exact module every path
 * shares, and jsdom gives it a real DOM and fake timers to assert against.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { init } from '@waynestate/wayne-ui-css/theme'

const ROTATOR = `
  <div class="wsu-rotator" data-wsu-rotate data-wsu-rotate-interval="1000">
    <p class="wsu-rotator__label" id="rotate-label">Announcements</p>
    <ul class="wsu-rotator__list" aria-labelledby="rotate-label">
      <li class="wsu-rotator__item" data-wsu-rotate-active>First announcement</li>
      <li class="wsu-rotator__item">Second announcement</li>
      <li class="wsu-rotator__item">Third announcement</li>
    </ul>
    <button type="button" data-wsu-rotate-pause aria-pressed="false">
      <span data-wsu-rotate-pause-state="running">Pause</span>
      <span data-wsu-rotate-pause-state="paused" hidden>Resume</span>
    </button>
  </div>`

const items = () => [...document.querySelectorAll('.wsu-rotator__item')]
const activeText = () => items().find((item) => item.hasAttribute('data-wsu-rotate-active'))?.textContent
const pauseButton = () => document.querySelector('[data-wsu-rotate-pause]')
const visiblePauseState = () =>
  [...document.querySelectorAll('[data-wsu-rotate-pause-state]')]
    .find((el) => !el.hidden)
    ?.getAttribute('data-wsu-rotate-pause-state')

describe('the rotator in the shared runtime', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    document.body.innerHTML = ROTATOR
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('keeps every item in the document the whole time, only one active', () => {
    init(document)

    expect(items()).toHaveLength(3)
    expect(activeText()).toBe('First announcement')

    vi.advanceTimersByTime(1000)
    expect(items()).toHaveLength(3)
    expect(activeText()).toBe('Second announcement')
  })

  it('advances one item at a time and wraps around', () => {
    init(document)

    vi.advanceTimersByTime(1000)
    expect(activeText()).toBe('Second announcement')
    vi.advanceTimersByTime(1000)
    expect(activeText()).toBe('Third announcement')
    vi.advanceTimersByTime(1000)
    expect(activeText()).toBe('First announcement')
  })

  it('stops advancing while paused and resumes from where it left off', () => {
    init(document)

    pauseButton().click()
    expect(pauseButton().getAttribute('aria-pressed')).toBe('true')
    expect(visiblePauseState()).toBe('paused')

    vi.advanceTimersByTime(5000)
    expect(activeText()).toBe('First announcement')

    pauseButton().click()
    expect(pauseButton().getAttribute('aria-pressed')).toBe('false')
    expect(visiblePauseState()).toBe('running')

    vi.advanceTimersByTime(1000)
    expect(activeText()).toBe('Second announcement')
  })

  it('does nothing for a rotator with fewer than two items', () => {
    document.body.innerHTML = `
      <div class="wsu-rotator" data-wsu-rotate>
        <ul class="wsu-rotator__list"><li class="wsu-rotator__item" data-wsu-rotate-active>Only announcement</li></ul>
      </div>`
    init(document)

    vi.advanceTimersByTime(10_000)
    expect(activeText()).toBe('Only announcement')
  })

  it('binds once, so a second init does not double the interval', () => {
    init(document)
    init(document)

    vi.advanceTimersByTime(1000)
    expect(activeText()).toBe('Second announcement')
  })
})

/**
 * `prefers-reduced-motion`, not `prefers-color-scheme`, but the same "check
 * live rather than once" idiom, so the stub is the same shape
 * drawer-breakpoint.test.js drives, restricted to the one query this file
 * cares about and given a way to fire its `change` listeners.
 */
const originalMatchMedia = globalThis.matchMedia

function driveableReducedMotion(initial) {
  const listeners = []
  let matches = initial
  globalThis.matchMedia = (media) => ({
    media,
    get matches() {
      return media === '(prefers-reduced-motion: reduce)' ? matches : false
    },
    onchange: null,
    addEventListener: (type, fn) => {
      if (type === 'change') listeners.push(fn)
    },
    removeEventListener: () => {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })
  globalThis.window.matchMedia = globalThis.matchMedia
  return {
    set(value) {
      matches = value
      listeners.forEach((fn) => fn({ matches: value }))
    },
  }
}

describe('the rotator under prefers-reduced-motion', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    document.body.innerHTML = ROTATOR
  })

  afterEach(() => {
    vi.useRealTimers()
    globalThis.matchMedia = originalMatchMedia
    globalThis.window.matchMedia = originalMatchMedia
  })

  it('does not rotate on its own, and settles on the item already active', () => {
    driveableReducedMotion(true)
    init(document)

    vi.advanceTimersByTime(12_000)
    expect(activeText()).toBe('First announcement')
    // The button reflects reality: nothing is rotating, so it offers to
    // start it, the same way it would if a reader had paused it themselves.
    expect(pauseButton().getAttribute('aria-pressed')).toBe('true')
    expect(visiblePauseState()).toBe('paused')
  })

  it('still rotates when the preference is off', () => {
    driveableReducedMotion(false)
    init(document)

    vi.advanceTimersByTime(1000)
    expect(activeText()).toBe('Second announcement')
  })

  it('starts rotating under the preference once the pause control is pressed', () => {
    driveableReducedMotion(true)
    init(document)

    pauseButton().click()
    expect(pauseButton().getAttribute('aria-pressed')).toBe('false')
    expect(visiblePauseState()).toBe('running')

    vi.advanceTimersByTime(1000)
    expect(activeText()).toBe('Second announcement')
  })

  it('stops an untouched rotator when the preference turns on mid-session', () => {
    const reducedMotion = driveableReducedMotion(false)
    init(document)

    vi.advanceTimersByTime(1000)
    expect(activeText()).toBe('Second announcement')

    reducedMotion.set(true)
    expect(pauseButton().getAttribute('aria-pressed')).toBe('true')

    vi.advanceTimersByTime(5000)
    expect(activeText()).toBe('Second announcement')
  })

  it('leaves a rotator alone once its pause button has been pressed by hand', () => {
    const reducedMotion = driveableReducedMotion(false)
    init(document)

    pauseButton().click()
    expect(pauseButton().getAttribute('aria-pressed')).toBe('true')

    // The preference changing afterwards must not overrule the reader's own
    // choice in either direction.
    reducedMotion.set(true)
    reducedMotion.set(false)
    expect(pauseButton().getAttribute('aria-pressed')).toBe('true')

    vi.advanceTimersByTime(5000)
    expect(activeText()).toBe('First announcement')
  })
})
