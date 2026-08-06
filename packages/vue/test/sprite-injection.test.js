/**
 * The icon sprite injection @waynestate/wayne-ui-css/theme adds so a CDN
 * deployment's icons work at all.
 *
 * An SVG <use href="..."> that points at a document on another origin renders
 * nothing in every browser, whatever the response headers on that document
 * say, which breaks every icon the moment the stylesheet and this script move
 * to a CDN and a consumer points `sprite` there too. Fetching the sprite and
 * injecting its <symbol> elements into the current document lets a matching
 * <use> be rewritten to a same-document reference instead, which is the one
 * form a browser will resolve without a second, cross-origin request.
 *
 * This lives here, in the Vue package, rather than in packages/css, because
 * the static-HTML, raw-PHP and Blade paths have no way to fake a fetch or run
 * an assertion at all: Vue already imports the exact same runtime module
 * every other consumer loads, and jsdom gives it a real fetch and a real
 * DOMParser to point at a fake response with.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

const SPRITE_ID = 'wsu-icon-sprite'

const fakeSprite = (id) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true">` +
  `<symbol id="${id}" viewBox="0 0 24 24"><path d="M4 12h16"/></symbol></svg>`

let init

// Imported once, lazily, so the module's own bootstrap (which runs on import,
// because jsdom's document is already `readyState: 'complete'` by the time a
// test file starts) fires against whatever fetch stub the first test happens
// to have installed, rather than a real network call to nothing.
beforeAll(async () => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('no fetch stubbed yet'))))
  ;({ init } = await import('@waynestate/wayne-ui-css/theme'))
  vi.unstubAllGlobals()
})

function addUse(href) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use')
  use.setAttribute('href', href)
  svg.append(use)
  document.body.append(svg)
  return use
}

// Nothing here is scoped to a mounted component, so nothing @vue/test-utils
// or the shared setup file cleans up automatically.
afterEach(() => {
  document.body.innerHTML = ''
  document.documentElement.removeAttribute('data-wsu-sprite')
  vi.unstubAllGlobals()
})

describe('icon sprite injection', () => {
  it('defaults to a sprite next to the script itself, not a guess about page structure', async () => {
    const fetchSpy = vi.fn(() => Promise.reject(new Error('offline')))
    vi.stubGlobal('fetch', fetchSpy)

    init(document)
    await vi.waitFor(() => expect(fetchSpy).toHaveBeenCalled())

    // Whatever the resolved URL is, it ends in /icons.svg because nothing
    // configured it: it was derived from this module's own location, which is
    // sibling to icons.svg in dist/, in both copied example trees, and in a
    // Laravel vendor:publish, not hardcoded to any one of those layouts. It is
    // deliberately not Vue's own DEFAULT_SPRITE ('/assets/wayne-ui/icons.svg'):
    // that is a different, independent guess this module has no part in.
    expect(fetchSpy.mock.calls[0][0]).toMatch(/\/icons\.svg$/)
  })

  it('keeps an unconfigured, unmatched reference exactly as it already worked when the fetch fails', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))))
    // A page that has never heard of any of this: same-origin, works today
    // without a scrap of JavaScript, and must go on doing so untouched.
    const use = addUse('assets/wayne-ui/icons.svg#wsu-menu')

    init(document)
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(use.getAttribute('href')).toBe('assets/wayne-ui/icons.svg#wsu-menu')
    expect(document.getElementById(SPRITE_ID)).toBeNull()
  })

  it('fetches a configured URL, injects it, and rewrites the matching <use> to a same-document reference', async () => {
    document.documentElement.setAttribute('data-wsu-sprite', 'https://wayneui.apps.wayne.edu/icons.svg')
    const fetchSpy = vi.fn(() =>
      Promise.resolve({ ok: true, text: () => Promise.resolve(fakeSprite('wsu-menu')) }),
    )
    vi.stubGlobal('fetch', fetchSpy)
    // Exactly the markup an existing consumer already emits, sprite option
    // pointed at the CDN: Icon.vue and the Blade <x-wsu::icon> component both
    // write `${sprite}#wsu-${name}`, never a bare fragment.
    const use = addUse('https://wayneui.apps.wayne.edu/icons.svg#wsu-menu')

    init(document)
    await vi.waitFor(() => expect(document.getElementById(SPRITE_ID)).not.toBeNull())

    expect(fetchSpy).toHaveBeenCalledWith('https://wayneui.apps.wayne.edu/icons.svg')
    expect(document.getElementById('wsu-menu')).not.toBeNull()
    expect(use.getAttribute('href')).toBe('#wsu-menu')

    // The injected root is the build's own sprite element, hidden the way it
    // already hides itself, not a wrapper of our own that hides it a second,
    // different way. width/height rather than a style attribute, so injecting
    // this markup does not need a page's CSP to allow inline style attributes.
    expect(document.getElementById(SPRITE_ID).getAttribute('width')).toBe('0')
    expect(document.getElementById(SPRITE_ID).getAttribute('height')).toBe('0')
  })

  it('fetches once no matter how many times init() runs against it', async () => {
    document.documentElement.setAttribute('data-wsu-sprite', 'https://wayneui.apps.wayne.edu/icons.svg')
    const fetchSpy = vi.fn(() =>
      Promise.resolve({ ok: true, text: () => Promise.resolve(fakeSprite('wsu-menu')) }),
    )
    vi.stubGlobal('fetch', fetchSpy)

    init(document)
    init(document)
    await vi.waitFor(() => expect(document.getElementById(SPRITE_ID)).not.toBeNull())
    init(document)
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(fetchSpy).toHaveBeenCalledTimes(1)
  })

  it('leaves a cross-origin reference exactly as broken as it was today when the fetch rejects', async () => {
    document.documentElement.setAttribute('data-wsu-sprite', 'https://wayneui.apps.wayne.edu/icons.svg')
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('network error'))))
    const use = addUse('https://wayneui.apps.wayne.edu/icons.svg#wsu-menu')

    init(document)
    await new Promise((resolve) => setTimeout(resolve, 0))

    // Unchanged, not merely visually equivalent: nothing here rewrote it, so it
    // is left in exactly the state that made icons render at 0x0 in the first
    // place. A future, successful init() call is what fixes it, not this one.
    expect(use.getAttribute('href')).toBe('https://wayneui.apps.wayne.edu/icons.svg#wsu-menu')
    expect(document.getElementById(SPRITE_ID)).toBeNull()
  })

  it('also fails gracefully on a non-ok response, without throwing', async () => {
    document.documentElement.setAttribute('data-wsu-sprite', 'https://wayneui.apps.wayne.edu/icons.svg')
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: false, status: 404 })))
    const use = addUse('https://wayneui.apps.wayne.edu/icons.svg#wsu-menu')

    expect(() => init(document)).not.toThrow()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(use.getAttribute('href')).toBe('https://wayneui.apps.wayne.edu/icons.svg#wsu-menu')
    expect(document.getElementById(SPRITE_ID)).toBeNull()
  })
})

/**
 * A missing sprite used to fail with nothing WayneUI-authored in the
 * console: every icon on the page still rendered at the right size,
 * completely empty, which reads as a stylesheet bug and sends whoever is
 * debugging it looking in the wrong file. The browser's own 404 names the
 * request, never what depended on it.
 *
 * Each test here uses a URL no other test in this file touches: injectSprite()
 * dedupes a warning per URL for the life of the module (see theme.js's own
 * warnedSpriteUrls), and this file imports that module once, so a shared URL
 * would let an earlier test's warning silence this one.
 */
describe('console warning on a failed sprite', () => {
  it('warns once, by name, when the sprite fails to load', async () => {
    const url = 'https://wayneui.apps.wayne.edu/warn-network.svg'
    document.documentElement.setAttribute('data-wsu-sprite', url)
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('network error'))))
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    init(document)
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(warnSpy).toHaveBeenCalledTimes(1)
    expect(warnSpy.mock.calls[0][0]).toContain(url)
    warnSpy.mockRestore()
  })

  it('warns on a 404 response, not only on a network error', async () => {
    const url = 'https://wayneui.apps.wayne.edu/warn-404.svg'
    document.documentElement.setAttribute('data-wsu-sprite', url)
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: false, status: 404 })))
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    init(document)
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(warnSpy).toHaveBeenCalledTimes(1)
    expect(warnSpy.mock.calls[0][0]).toContain(url)
    warnSpy.mockRestore()
  })

  it('warns once for the same failed URL no matter how many icons trigger a retry', async () => {
    const url = 'https://wayneui.apps.wayne.edu/warn-repeat.svg'
    document.documentElement.setAttribute('data-wsu-sprite', url)
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))))
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    // Stands in for several <Icon>s each triggering their own call to
    // init(), the way useChromeRuntime() does once per mounted subtree: a
    // failed attempt clears the shared in-flight promise (see injectSprite's
    // own comment), so each of these genuinely re-fetches.
    init(document)
    await new Promise((resolve) => setTimeout(resolve, 0))
    init(document)
    await new Promise((resolve) => setTimeout(resolve, 0))
    init(document)
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(warnSpy).toHaveBeenCalledTimes(1)
    warnSpy.mockRestore()
  })

  it('stays quiet on the happy path', async () => {
    const url = 'https://wayneui.apps.wayne.edu/warn-success.svg'
    document.documentElement.setAttribute('data-wsu-sprite', url)
    vi.stubGlobal('fetch', vi.fn(() =>
      Promise.resolve({ ok: true, text: () => Promise.resolve(fakeSprite('wsu-warn-success')) }),
    ))
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    init(document)
    await vi.waitFor(() => expect(document.getElementById(SPRITE_ID)).not.toBeNull())

    expect(warnSpy).not.toHaveBeenCalled()
    warnSpy.mockRestore()
  })
})
