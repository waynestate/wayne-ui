/**
 * Tabs in the shared runtime, which is what the paths with no component
 * layer under them get.
 *
 * Vue's Tabs holds selection in reactive state and implements the keyboard
 * pattern itself; the static, raw-PHP and Blade paths render the same
 * tablist/tab/tabpanel markup with nothing behind it, so a screen reader user
 * was told they were on a tab widget and the arrow keys did nothing at all,
 * which is worse than the honest link-based variant it could have shipped
 * instead.
 *
 * Lives in the Vue package for the same reason table-sort.test.js does: Vue
 * imports the exact runtime module every other consumer loads, and jsdom
 * gives it a real DOM to assert against. The other three paths have no way
 * to run an assertion at all.
 *
 * The markup below matches what packages/css/src/theme.js expects: a
 * `data-wsu-tabs` wrapper, a `role="tablist"`, and a `role="tabpanel"` per
 * tab found through `aria-controls`.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { init } from '@waynestate/wayne-ui-css/theme'

const TABS = `
  <div class="wsu-tabs" data-wsu-tabs>
    <div class="wsu-tabs__list" role="tablist" aria-label="Course details">
      <button class="wsu-tabs__tab" type="button" role="tab" id="tab-schedule"
        aria-controls="panel-schedule" aria-selected="true" tabindex="0">Schedule</button>
      <button class="wsu-tabs__tab" type="button" role="tab" id="tab-prerequisites"
        aria-controls="panel-prerequisites" aria-selected="false" tabindex="-1">Prerequisites</button>
      <button class="wsu-tabs__tab" type="button" role="tab" id="tab-seats"
        aria-controls="panel-seats" aria-selected="false" tabindex="-1">Seats</button>
    </div>
    <div class="wsu-tabs__panel" role="tabpanel" id="panel-schedule" aria-labelledby="tab-schedule" tabindex="0">Monday and Wednesday</div>
    <div class="wsu-tabs__panel" role="tabpanel" id="panel-prerequisites" aria-labelledby="tab-prerequisites" tabindex="0" hidden>CSC 1100</div>
    <div class="wsu-tabs__panel" role="tabpanel" id="panel-seats" aria-labelledby="tab-seats" tabindex="0" hidden>12 of 40</div>
  </div>`

const tabs = () => [...document.querySelectorAll('[role="tab"]')]
const selected = () => tabs().map((t) => t.getAttribute('aria-selected'))
const tabIndexes = () => tabs().map((t) => t.getAttribute('tabindex'))
const hiddenPanels = () => [...document.querySelectorAll('[role="tabpanel"]')].map((p) => p.hidden)

describe('tabs in the shared runtime', () => {
  beforeEach(() => {
    document.body.innerHTML = TABS
    init(document)
  })

  it('selects a tab on click and hides every other panel', () => {
    tabs()[1].click()
    expect(selected()).toEqual(['false', 'true', 'false'])
    expect(hiddenPanels()).toEqual([true, false, true])
  })

  it('keeps a single tab stop with a roving tabindex', () => {
    expect(tabIndexes()).toEqual(['0', '-1', '-1'])
    tabs()[2].click()
    expect(tabIndexes()).toEqual(['-1', '-1', '0'])
  })

  it('moves and selects with the arrow keys, wrapping at the ends', () => {
    tabs()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    expect(selected()).toEqual(['false', 'true', 'false'])

    tabs()[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    expect(selected()).toEqual(['false', 'false', 'true'])

    // Wraps past the last tab back to the first.
    tabs()[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    expect(selected()).toEqual(['true', 'false', 'false'])

    tabs()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
    expect(selected()).toEqual(['false', 'false', 'true'])
  })

  it('jumps to the first or last tab on Home and End', () => {
    tabs()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
    expect(selected()).toEqual(['false', 'false', 'true'])

    tabs()[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }))
    expect(selected()).toEqual(['true', 'false', 'false'])
  })

  it('moves focus along with selection, so a screen reader lands in the panel it announced', () => {
    tabs()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    expect(document.activeElement).toBe(tabs()[1])
  })

  it('leaves a tab set alone when a component layer says it owns selection', () => {
    // Vue's Tabs binds its own click and keydown handlers. Binding here as
    // well put two handlers on one button: the same failure table sorting
    // already documents, one press selecting and immediately reverting.
    document.body.innerHTML = TABS.replace('class="wsu-tabs" data-wsu-tabs', 'class="wsu-tabs" data-wsu-tabs="component"')
    init(document)

    const tab = document.querySelector('[role="tab"]')
    expect(tab.dataset.wsuTabsBound).toBeUndefined()

    tabs()[1].click()
    expect(selected()).toEqual(['true', 'false', 'false'])
  })

  it('binds once, so a second init does not double-fire a selection', () => {
    init(document)
    tabs()[1].click()
    expect(selected()).toEqual(['false', 'true', 'false'])
  })
})
