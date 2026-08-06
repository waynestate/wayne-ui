/**
 * The error summary in the shared runtime, which is what the three non-Vue
 * paths (static HTML, raw PHP, Blade) get: see theme.js's own comment above
 * `initErrorSummary()` and `ErrorSummary.vue`'s doc comment for why focus and
 * `role="alert"` are never both on the same element.
 *
 * A page can render more than one `.wsu-error-summary` (a form embedded
 * inside another, or two independent forms on one page), and a page driven by
 * Livewire, Turbo or htmx can insert one after the runtime has already run.
 * Both are exercised here: only the first summary present at init ever takes
 * focus, every other one present at init is announced instead, and anything
 * that arrives later is always announced, never focused, because moving focus
 * away from whatever the person is doing is worse than an announcement.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { init } from '@waynestate/wayne-ui-css/theme'

const summary = (id, { opted = false } = {}) => `
  <div
    class="wsu-error-summary"
    id="${id}"
    ${opted ? 'data-wsu-error-summary="component"' : ''}
    tabindex="-1"
  >
    <h2>There is a problem</h2>
    <ul class="wsu-error-summary__list">
      <li><a href="#field">A field is required</a></li>
    </ul>
  </div>`

const byId = (id) => document.getElementById(id)

// The MutationObserver callback that reacts to a late insertion runs as a
// microtask, after the synchronous script that inserted the node returns.
const flushMicrotasks = () => new Promise((resolve) => queueMicrotask(resolve))

describe('error summary in the shared runtime', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  it('focuses a single summary and leaves it with no role', () => {
    document.body.innerHTML = summary('only')
    init(document)

    expect(document.activeElement).toBe(byId('only'))
    expect(byId('only').hasAttribute('role')).toBe(false)
  })

  it('focuses only the first of two summaries; the second is announced instead', () => {
    document.body.innerHTML = summary('first') + summary('second')
    init(document)

    expect(document.activeElement).toBe(byId('first'))
    expect(byId('first').hasAttribute('role')).toBe(false)

    expect(document.activeElement).not.toBe(byId('second'))
    expect(byId('second').getAttribute('role')).toBe('alert')
  })

  it('announces, but never focuses, a summary inserted after init', async () => {
    document.body.innerHTML = summary('first')
    init(document)

    const button = document.createElement('button')
    document.body.appendChild(button)
    button.focus()

    document.body.insertAdjacentHTML('beforeend', summary('late'))
    await flushMicrotasks()

    expect(byId('late').getAttribute('role')).toBe('alert')
    expect(document.activeElement).toBe(button)
  })

  it('leaves an opted-out summary alone, whether present at init or inserted later', async () => {
    document.body.innerHTML = summary('first') + summary('opted', { opted: true })
    init(document)

    expect(byId('opted').hasAttribute('role')).toBe(false)
    expect(document.activeElement).not.toBe(byId('opted'))

    document.body.insertAdjacentHTML('beforeend', summary('late-opted', { opted: true }))
    await flushMicrotasks()

    expect(byId('late-opted').hasAttribute('role')).toBe(false)
  })
})
