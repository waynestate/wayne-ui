/**
 * DEFAULT_SPRITE's own address, and specifically what it does with Vite's
 * BASE_URL.
 *
 * A Citadel deployment is normally served from a subpath, not the domain
 * root, and `import.meta.env.BASE_URL` is how Vite exposes that subpath to
 * code it builds. A default that ignored it and asked for
 * `/assets/wayne-ui/icons.svg` unconditionally would be asking the domain
 * root for a file that only exists under the subpath, and every icon on the
 * page would render empty with nothing in the markup to explain it.
 *
 * `import.meta.env.BASE_URL` is a real, mutable object at test time, unlike a
 * production build, which inlines it to a string literal once and for good.
 * DEFAULT_SPRITE is computed once, at module evaluation, the same as a real
 * deployed build would compute it, so the only way to see it react to a
 * different BASE_URL here is to set the value first and then let
 * vi.resetModules() force the module to evaluate again.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'

const originalBaseUrl = import.meta.env.BASE_URL

afterEach(() => {
  import.meta.env.BASE_URL = originalBaseUrl
  document.documentElement.removeAttribute('data-wsu-sprite')
  vi.unstubAllGlobals()
  vi.resetModules()
})

describe('DEFAULT_SPRITE and BASE_URL', () => {
  it('keeps the historical root-absolute path when the app is served from the root', async () => {
    import.meta.env.BASE_URL = '/'
    vi.resetModules()

    const { DEFAULT_SPRITE } = await import('../src/composables/sprite.js')

    expect(DEFAULT_SPRITE).toBe('/assets/wayne-ui/icons.svg')
  })

  it('prefixes a subpath BASE_URL onto the default sprite path', async () => {
    import.meta.env.BASE_URL = '/citadel/some-app/'
    vi.resetModules()

    const { DEFAULT_SPRITE } = await import('../src/composables/sprite.js')

    expect(DEFAULT_SPRITE).toBe('/citadel/some-app/assets/wayne-ui/icons.svg')
  })

  it('does not double the slash when BASE_URL is missing its trailing one', async () => {
    import.meta.env.BASE_URL = '/citadel/some-app'
    vi.resetModules()

    const { DEFAULT_SPRITE } = await import('../src/composables/sprite.js')

    expect(DEFAULT_SPRITE).toBe('/citadel/some-app/assets/wayne-ui/icons.svg')
  })

  // Named for what it actually proves. It asserts the SOURCE default, which is
  // what a consumer importing `@waynestate/wayne-ui-vue/src` gets. It does not
  // prove anything about the published bundle, where Vite has already replaced
  // import.meta.env.BASE_URL with this package's own base, so a subpath
  // deployment must still pass `sprite` explicitly. The title used to promise
  // that such a deployment "still guesses the right URL", which is false for
  // the artifact almost everybody installs.
  it('is what install() falls back to when no sprite option is given, in a source build', async () => {
    import.meta.env.BASE_URL = '/citadel/some-app/'
    vi.resetModules()
    // Stands in for @waynestate/wayne-ui-vue's own production build, so the
    // shared runtime's own auto-bootstrap guess never fires and only
    // install()'s fetch is under test here. See sprite-bootstrap-timing.test.js.
    vi.stubGlobal('__WSU_VUE_BUNDLE__', true)
    const fetchSpy = vi.fn(() => Promise.reject(new Error('offline')))
    vi.stubGlobal('fetch', fetchSpy)

    const { install } = await import('../src/plugin.js')
    install({ provide: vi.fn(), component: vi.fn() }, {})

    expect(fetchSpy).toHaveBeenCalledWith('/citadel/some-app/assets/wayne-ui/icons.svg')
  })

  it('leaves an explicit sprite option untouched, whatever BASE_URL is, because that address was already resolved by whoever passed it', async () => {
    import.meta.env.BASE_URL = '/citadel/some-app/'
    vi.resetModules()
    vi.stubGlobal('__WSU_VUE_BUNDLE__', true)
    const fetchSpy = vi.fn(() => Promise.reject(new Error('offline')))
    vi.stubGlobal('fetch', fetchSpy)

    const { install } = await import('../src/plugin.js')
    install({ provide: vi.fn(), component: vi.fn() }, { sprite: 'https://cdn.example.edu/icons.svg' })

    expect(fetchSpy).toHaveBeenCalledWith('https://cdn.example.edu/icons.svg')
  })
})
