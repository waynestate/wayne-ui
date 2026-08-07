/**
 * Multi-instance coordination for ErrorSummary.vue.
 *
 * The shared runtime in @waynestate/wayne-ui-css/theme solves "more than one
 * summary on the page" for the three non-Vue paths: see theme.js's own
 * comment above `initErrorSummary()`. The first summary present is focused,
 * every other one gets `role="alert"` instead, and anything that arrives
 * later is announced without stealing focus. ErrorSummary.vue opts out of
 * that runtime, see its own header comment, because the resubmission case
 * needs Vue's own reactivity to detect, so it has to reproduce the same
 * contract itself, at module scope rather than by querying the DOM.
 *
 * Every wrapper made here is unmounted in afterEach, rather than relying on
 * setup.js's afterEach, which only clears `document.body.innerHTML` and never
 * calls a component's `onUnmounted`. Module state that only ever cleared
 * there would leak from test to test within this file, and unmounting here
 * deliberately doubles as proof that the release path an unmount exercises
 * actually works.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { mountInPage } from './helpers.js'

import ErrorSummary from '../src/components/ErrorSummary.vue'

const errors = { reason: 'Tell us why you need this override.' }

let wrappers = []

function mountSummary(props = {}) {
  const wrapper = mountInPage(ErrorSummary, { props: { errors, ...props } })
  wrappers.push(wrapper)
  return wrapper
}

afterEach(() => {
  wrappers.forEach((wrapper) => wrapper.unmount())
  wrappers = []
})

describe('ErrorSummary multi-instance coordination', () => {
  it('focuses the first of two summaries and demotes the second to role="alert"', async () => {
    const first = mountSummary()
    await nextTick()
    const second = mountSummary()
    await nextTick()

    expect(document.activeElement).toBe(first.element)
    expect(first.attributes('role')).toBeUndefined()

    expect(document.activeElement).not.toBe(second.element)
    expect(second.attributes('role')).toBe('alert')
  })

  it('gives a summary mounted after another already has errors role="alert" without stealing focus', async () => {
    const first = mountSummary()
    await nextTick()
    expect(document.activeElement).toBe(first.element)

    const second = mountSummary()
    await nextTick()

    expect(document.activeElement).toBe(first.element)
    expect(second.attributes('role')).toBe('alert')
  })

  it('lets a later summary claim focus once the first empties out', async () => {
    const first = mountSummary()
    await nextTick()
    expect(document.activeElement).toBe(first.element)

    await first.setProps({ errors: {} })
    await nextTick()

    const second = mountSummary()
    await nextTick()

    expect(document.activeElement).toBe(second.element)
    expect(second.attributes('role')).toBeUndefined()
  })

  it('leaves a passive summary out of coordination entirely, so it cannot consume the focus claim', async () => {
    // The critic pass before 2.0.7 found the case this pins: a summary with
    // autofocus false will never use focus, so letting it claim the slot
    // demoted the summary that actually wanted it. The runtime's contract is
    // that opting out opts out of all of this, and the Vue path owes the same.
    const passive = mountSummary({ autofocus: false })
    await nextTick()
    expect(document.activeElement).not.toBe(passive.element)
    expect(passive.attributes('role')).toBe('alert')

    const active = mountSummary()
    await nextTick()

    expect(document.activeElement).toBe(active.element)
    expect(active.attributes('role')).toBeUndefined()
  })

  it('releases its claim on unmount, so a fresh summary afterward can claim focus', async () => {
    const first = mountSummary()
    await nextTick()
    expect(document.activeElement).toBe(first.element)

    first.unmount()
    wrappers = wrappers.filter((wrapper) => wrapper !== first)

    const second = mountSummary()
    await nextTick()

    expect(document.activeElement).toBe(second.element)
    expect(second.attributes('role')).toBeUndefined()
  })
})
