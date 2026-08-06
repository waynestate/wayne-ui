/**
 * The split this module's own auto-bootstrap makes at import time: everything
 * except the sprite wires up the instant the module runs, and the sprite is
 * deferred by one scheduler turn.
 *
 * Without the split, a bundled Vue entry that imports this module as a
 * dependency, which is what @waynestate/wayne-ui-vue does, ran the whole of
 * init() before the importing script's own top-level code had a chance to
 * run: ES modules evaluate a dependency fully before the code that imports
 * it. @waynestate/wayne-ui-vue's plugin sets `data-wsu-sprite` on <html> from
 * `app.use(WayneUI, { sprite })`, and that call is later code, so init()'s
 * first pass at the sprite always read a guess based on this module's own
 * bundled location, a Vite chunk with no icons.svg anywhere near it, and
 * fetched a URL that 404d. Inertia made it worse: createInertiaApp() is
 * async and reaches `app.use()` several of its own microtask hops later, so
 * even a single deferred microtask here still ran first.
 *
 * The drawer and search wiring cannot pay for that wait. A page interacted
 * with the instant it paints should not find its menu button inert, so this
 * file checks the two halves separately: the drawer answers a click with no
 * timer advanced at all, and the sprite fetch only fires once a timer runs,
 * by which point a plugin has had every opportunity to set the real URL.
 *
 * vi.resetModules() plus a dynamic import inside each test is what lets the
 * module's own top-level bootstrap run again for that test: an ordinary
 * `import` at the top of a file only ever evaluates it once per file, exactly
 * the browser behavior this defect depended on.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const SORTABLE = `
  <table class="wsu-table">
    <thead><tr><th scope="col"><button class="wsu-table__sort" type="button">Course</button></th></tr></thead>
    <tbody>
      <tr><th scope="row">CSC 2110</th></tr>
      <tr><th scope="row">CSC 1500</th></tr>
    </tbody>
  </table>`

// One of everything the bootstrap is supposed to reach.
const FIXTURE = `
  <button data-wsu-drawer-toggle="menu"></button>
  <div id="menu"></div>
  <button data-wsu-theme-toggle></button>
  <button data-wsu-search-toggle="search-row"></button>
  <div id="search-row" hidden><input data-wsu-search-hotkey></div>
  ${SORTABLE}`

const rowOrder = () =>
  [...document.querySelectorAll('tbody th[scope=row]')].map((cell) => cell.textContent.trim())

function addDrawerTrigger() {
  document.body.innerHTML = `
    <button data-wsu-drawer-toggle="menu"></button>
    <div id="menu"></div>
  `
  return document.querySelector('[data-wsu-drawer-toggle]')
}

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers()
})

afterEach(() => {
  document.body.innerHTML = ''
  document.documentElement.removeAttribute('data-wsu-sprite')
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('the module bootstrap that runs at import time', () => {
  it('wires up a drawer synchronously, before any timer has run', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))))
    const trigger = addDrawerTrigger()

    await import('@waynestate/wayne-ui-css/theme')

    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    trigger.click()
    // No fake timer advanced yet, and the drawer already answers: the rest of
    // init() is not waiting on anything the sprite piece does.
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
  })

  it('wires table sorting, which only the Vue paths used to get', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))))
    document.body.innerHTML = SORTABLE

    await import('@waynestate/wayne-ui-css/theme')

    document.querySelector('.wsu-table__sort').click()
    expect(rowOrder()).toEqual(['CSC 1500', 'CSC 2110'])
    expect(document.querySelector('th[scope=col]').getAttribute('aria-sort')).toBe('ascending')
  })

  /**
   * The two ways into the bootstrap have to wire the same things.
   *
   * They used to name the functions separately, and the lists drifted: sorting
   * was added to one and not the other. A module script is deferred, so it
   * always takes the already-interactive path, which is the one that was
   * missing it. The result was a sort button that worked in Vue, because that
   * path calls init() again on mount, and did nothing on the other three.
   *
   * Comparing the two paths catches the next thing that gets added to one of
   * them, which naming one behavior in a test does not.
   */
  it('wires the same behavior whether the document was still loading or not', async () => {
    const wiring = async (readyState) => {
      vi.resetModules()
      vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))))
      Object.defineProperty(document, 'readyState', { value: readyState, configurable: true })
      document.body.innerHTML = FIXTURE

      await import('@waynestate/wayne-ui-css/theme')
      if (readyState === 'loading') document.dispatchEvent(new Event('DOMContentLoaded'))

      return {
        drawer: document.querySelector('[data-wsu-drawer-toggle]').getAttribute('aria-expanded'),
        theme: document.querySelector('[data-wsu-theme-toggle]').getAttribute('aria-pressed'),
        sort: document.querySelector('.wsu-table__sort').dataset.wsuSortBound ?? null,
        search: document.querySelector('[data-wsu-search-toggle]').getAttribute('aria-expanded'),
      }
    }

    const loading = await wiring('loading')
    const interactive = await wiring('interactive')

    expect(interactive).toEqual(loading)
    // And neither is trivially empty, which would make the comparison pass by
    // wiring nothing at all on both paths.
    expect(interactive.sort).toBe('true')
    expect(interactive.drawer).toBe('false')
  })

  it('defers the sprite fetch, so a plugin setting data-wsu-sprite right after import is still the URL read', async () => {
    const fetchSpy = vi.fn(() =>
      Promise.resolve({ ok: true, text: () => Promise.resolve('<svg></svg>') }),
    )
    vi.stubGlobal('fetch', fetchSpy)

    await import('@waynestate/wayne-ui-css/theme')

    // Nothing has fetched yet. Fetching here, before any other code in the
    // importing script has run, is exactly the wrong-URL guess the defect was.
    expect(fetchSpy).not.toHaveBeenCalled()

    // Stands in for @waynestate/wayne-ui-vue's plugin, or Inertia's own
    // several-microtask-hops-later mount, setting the real location after
    // this module already evaluated.
    document.documentElement.setAttribute('data-wsu-sprite', '/real/icons.svg')

    await vi.runAllTimersAsync()

    expect(fetchSpy).toHaveBeenCalledWith('/real/icons.svg')
    expect(fetchSpy).toHaveBeenCalledTimes(1)
  })

  /**
   * The deferral above is a wait, not a guarantee: it only ever gave a
   * plugin's correction a single scheduler turn's head start. A code-split
   * Inertia page component resolves through a real dynamic import(), a
   * network fetch for the chunk, not a handful of microtasks, and that fetch
   * reliably outlasts a same-tick setTimeout(0). Measured against a real
   * production build (npm run build, served, not the dev server), the guess
   * fired and 404d on every single load, because data-wsu-sprite was still
   * unset when the timer ran: resolvePageComponent()'s import() had not
   * settled yet, so createInertiaApp()'s setup() had not run, so
   * app.use(WayneUI, { sprite }) had not either.
   *
   * @waynestate/wayne-ui-vue's own production build (never vitest, see
   * packages/vue/vite.config.js's `define`) replaces __WSU_VUE_BUNDLE__ with
   * `true`, which this test stands in for directly: no scheduler turn, however
   * many, makes this module fetch on its own guess once that flag is set,
   * because the only fetch that consumer path is ever going to get is the
   * one packages/vue/src/plugin.js's install() issues itself, with the real
   * URL, synchronously, the moment it is known.
   */
  it('never fetches on its own guess when bundled for Vue, no matter how long the correction takes', async () => {
    vi.stubGlobal('__WSU_VUE_BUNDLE__', true)
    const fetchSpy = vi.fn(() =>
      Promise.resolve({ ok: true, text: () => Promise.resolve('<svg></svg>') }),
    )
    vi.stubGlobal('fetch', fetchSpy)

    await import('@waynestate/wayne-ui-css/theme')

    // Every timer this module could have scheduled, run out, with
    // data-wsu-sprite still unset: the code-split page component chunk that
    // would eventually set it has not "arrived" in this test at all.
    await vi.runAllTimersAsync()

    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
