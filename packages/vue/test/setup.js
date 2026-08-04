/**
 * Test setup.
 *
 * Two things: the axe matcher, and a document that axe can actually reason
 * about. axe evaluates a live tree, so every component under test is mounted
 * into the real document rather than into a detached fragment — a detached node
 * has no computed roles, no landmark context and no duplicate-id neighbours,
 * which is most of what we want checked.
 */
import { expect, afterEach } from 'vitest'
import { config } from '@vue/test-utils'
import * as matchers from 'vitest-axe/matchers'

expect.extend(matchers)

/**
 * Render transitions for real.
 *
 * @vue/test-utils stubs <Transition> and <TransitionGroup> by default, which
 * replaces them with a placeholder element. That would take the toast region's
 * landmark and its accessible name out of the tree — axe would then be auditing
 * something the browser never renders, and the class-name contract would be
 * checked against markup that does not exist.
 */
config.global.stubs = { transition: false, 'transition-group': false }

/**
 * jsdom gaps, not component behaviour.
 *
 * jsdom implements neither matchMedia nor ResizeObserver, and the shared
 * runtime uses both — matchMedia to collapse the narrow-viewport search row
 * when the window widens, and ResizeObserver to publish the app bar's measured
 * height. Stubbed rather than guarded around, because a browser without them
 * does not exist and adding runtime feature checks for a test environment is
 * how production code slowly fills up with dead branches.
 *
 * `matches: false` everywhere means the stubs describe a narrow viewport, which
 * is the state where the drawer and the collapsed search row are live — the
 * more interesting half of the responsive behaviour to have under test.
 */
if (typeof globalThis.matchMedia !== 'function') {
  globalThis.matchMedia = (media) => ({
    media,
    matches: false,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })
  globalThis.window.matchMedia = globalThis.matchMedia
}

if (typeof globalThis.ResizeObserver !== 'function') {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  globalThis.window.ResizeObserver = globalThis.ResizeObserver
}

// jsdom keeps the document between test files in a worker, so anything a test
// attached has to go — otherwise a later test sees another's landmarks and
// duplicate ids, and fails for a reason that has nothing to do with it.
afterEach(() => {
  document.body.innerHTML = ''
})
