/**
 * The plugin's own responsibility for the icon sprite, once
 * @waynestate/wayne-ui-css/theme's own auto-bootstrap stops guessing at it.
 *
 * See sprite-bootstrap-timing.test.js for the other half: that file proves
 * the shared runtime never fetches on a guessed URL once
 * @waynestate/wayne-ui-vue's production build sets __WSU_VUE_BUNDLE__. This
 * file proves the plugin actually supplies the fetch that guess used to
 * stand in for, with the real URL, synchronously, in install() itself,
 * rather than leaving the sprite to arrive only whenever some later mount
 * happens to call init() again.
 *
 * A guaranteed 404 and console error on every fresh Inertia page load, from
 * exactly this gap, was reproduced against a real production build
 * (`npm run build`, served, not the dev server) before this fix: the guess
 * fired before app.use(WayneUI, { sprite }) had run even once, because a
 * code-split page component resolves through a real network fetch, not a
 * handful of microtasks, and that fetch reliably outlasts a same-tick
 * setTimeout(0).
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp } from 'vue'
import WayneUI, { install } from '../src/plugin.js'

afterEach(() => {
  document.documentElement.removeAttribute('data-wsu-sprite')
  vi.unstubAllGlobals()
})

function fakeApp() {
  return { provide: vi.fn(), component: vi.fn() }
}

describe('install() and the icon sprite', () => {
  it('fetches the configured sprite itself, synchronously, with no timer involved', () => {
    const fetchSpy = vi.fn(() =>
      Promise.resolve({ ok: true, text: () => Promise.resolve('<svg></svg>') }),
    )
    vi.stubGlobal('fetch', fetchSpy)

    install(fakeApp(), { sprite: '/vendor/wayne-ui/icons.svg' })

    // No setTimeout, no microtask wait: the fetch is already in flight the
    // instant install() returns.
    expect(fetchSpy).toHaveBeenCalledWith('/vendor/wayne-ui/icons.svg')
    expect(fetchSpy).toHaveBeenCalledTimes(1)
  })

  it('sets data-wsu-sprite before fetching, so the URL it fetches is always the one it just published', () => {
    const seen = []
    vi.stubGlobal('fetch', vi.fn(() => {
      seen.push(document.documentElement.getAttribute('data-wsu-sprite'))
      return Promise.reject(new Error('offline'))
    }))

    install(fakeApp(), { sprite: '/custom/icons.svg' })

    expect(document.documentElement.getAttribute('data-wsu-sprite')).toBe('/custom/icons.svg')
    expect(seen).toEqual(['/custom/icons.svg'])
  })

  it('leaves a Blade-set attribute alone and fetches that instead, on a page the two paths share', () => {
    document.documentElement.setAttribute('data-wsu-sprite', '/from/blade.svg')
    const fetchSpy = vi.fn(() => Promise.reject(new Error('offline')))
    vi.stubGlobal('fetch', fetchSpy)

    install(fakeApp(), { sprite: '/from/vue-option.svg' })

    expect(document.documentElement.getAttribute('data-wsu-sprite')).toBe('/from/blade.svg')
    expect(fetchSpy).toHaveBeenCalledWith('/from/blade.svg')
  })

  it('is the default export too, the way app.use(WayneUI, ...) calls it', () => {
    const fetchSpy = vi.fn(() => Promise.reject(new Error('offline')))
    vi.stubGlobal('fetch', fetchSpy)

    const app = createApp({ render: () => null })
    app.use(WayneUI, { sprite: '/from/app-use.svg' })

    expect(fetchSpy).toHaveBeenCalledWith('/from/app-use.svg')
  })
})
