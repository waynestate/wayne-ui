/**
 * jsdom gaps, not application behaviour.
 *
 * jsdom implements neither matchMedia nor ResizeObserver, and the WayneUI
 * chrome runtime uses both: matchMedia to collapse the narrow-viewport search
 * row when the window widens, and ResizeObserver to publish the app bar's
 * measured height. Stubbed rather than guarded around, because a browser without
 * them does not exist and adding feature checks for a test environment is how
 * production code slowly fills up with dead branches.
 */
import { afterEach } from 'vitest'
import { config } from '@vue/test-utils'

// Render transitions for real. @vue/test-utils stubs them by default, which
// would replace elements the contract checks with placeholders.
config.global.stubs = { transition: false, 'transition-group': false }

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
// attached has to go, or a later test sees another's landmarks and duplicate ids.
afterEach(() => {
  document.body.innerHTML = ''
})
