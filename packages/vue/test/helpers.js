/**
 * Shared test helpers.
 *
 * `renderInPage` exists because axe needs context. A component mounted on its
 * own is missing the landmark structure, heading outline and unique-id
 * neighbourhood that half the useful rules operate on, so components are
 * mounted into the document inside whatever wrapper makes them legal there.
 */
import { mount } from '@vue/test-utils'
import { axe } from 'vitest-axe'

/**
 * Rules that cannot produce a meaningful result under jsdom.
 *
 * Disabled, not ignored: colour contrast is gated far more strictly than axe
 * would manage anyway, by the token contrast suite in packages/tokens, which
 * checks every semantic pair in both themes before any of this is built.
 * jsdom has no layout or paint, so axe can only return "incomplete" here.
 */
const JSDOM_UNAVAILABLE = {
  'color-contrast': { enabled: false },
  'target-size': { enabled: false },
}

export function mountInPage(component, options = {}) {
  return mount(component, { attachTo: document.body, ...options })
}

/**
 * Wait for a leave transition to finish removing its element.
 *
 * jsdom never fires transitionend, so Vue falls back to its "no duration
 * detected" path and resolves after two animation frames. Waiting for those is
 * what lets a test assert that the node is genuinely gone rather than merely
 * scheduled to go.
 */
export function flushTransitions() {
  return new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 0))),
  )
}

/** Run axe over a wrapper's element and return the result. */
export function auditElement(element, rules = {}) {
  return axe(element, { rules: { ...JSDOM_UNAVAILABLE, ...rules } })
}

/**
 * Mount, audit, unmount.
 *
 * `main` is the default host because most components are page content, and a
 * fragment of page content sitting directly in <body> trips the "all content
 * must be in a landmark" rule for reasons that have nothing to do with the
 * component.
 */
export async function auditComponent(component, options = {}) {
  const { rules, host = 'main', ...mountOptions } = options

  const container = document.createElement(host)
  document.body.appendChild(container)

  const wrapper = mount(component, { attachTo: container, ...mountOptions })
  const results = await auditElement(container, rules)

  wrapper.unmount()
  container.remove()

  return results
}
