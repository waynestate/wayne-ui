/**
 * Where the icon sprite lives.
 *
 * The static path writes `<use href="assets/wayne-ui/icons.svg#wsu-menu">` with
 * a relative path, because it knows exactly where it copied the file. A Vue app
 * does not: the sprite may be in /public, on a CDN, or fingerprinted by Vite.
 * So the location is configured once, via the plugin, or a provide() near the
 * root, and every Icon reads it from there rather than each component hard-
 * coding a guess.
 */
import { inject } from 'vue'

export const spriteKey = Symbol('wsu-icon-sprite')

/**
 * Matches where `php artisan wayne-ui:install` and the docs both put it,
 * prefixed with wherever Vite thinks the application itself is served from.
 *
 * `import.meta.env.BASE_URL` is `/` for an app served from the domain root and
 * something like `/some-app/` for one that is not. A Citadel application is the
 * former: each gets its own subdomain and is served from the root of it, which
 * is why this documentation site is `wayneui.apps.wayne.edu/` rather than a path
 * under something else. An earlier version of this comment said the opposite,
 * and the Vue guide said the opposite of that, so one of the two was misleading
 * whoever read it next.
 *
 * HOW THE BASE IS FOUND, in order, and why there are two mechanisms.
 *
 * Vite replaces `import.meta.env.BASE_URL` with a literal when it builds, so in
 * the published bundle that token has already become THIS package's base, `/`,
 * frozen at our build. It is only live for a consumer importing
 * `@waynestate/wayne-ui-vue/src` and building the source themselves. So:
 *
 * 1. When the inlined base is anything other than `/`, trust it. That can only
 *    happen in a source build, where it is the consumer's own value.
 * 2. When it is `/`, that is either a genuine root deployment or the frozen
 *    literal, and the two cannot be told apart. Resolve from `import.meta.url`
 *    instead: the consumer's bundler emits this module inside THEIR bundle,
 *    under THEIR base, so the module's own URL carries the answer. The sprite
 *    sits under the same `assets/` directory the bundle does, so everything up
 *    to and including the first `/assets/` segment of this module's path IS the
 *    deployed asset root. This is the same trick `wayne-ui-theme.js` uses to
 *    find its sibling sprite, proven there first.
 * 3. When the module URL has no `/assets/` segment, guess nothing. That is the
 *    dev server (`/node_modules/.vite/...`), a test runner (`file:///...`), or
 *    a layout this cannot know, and the historical root default is the answer
 *    that was always right for those.
 *
 * Measured under a real `base: '/subapp/'` build before shipping: the frozen
 * literal asked the domain root and every icon rendered blank; this resolves
 * `/subapp/assets/wayne-ui/icons.svg` and they paint.
 *
 * This is only the fallback: an explicit `app.use(WayneUI, { sprite })` option,
 * or an explicit `mark` passed to a component that takes one, is an address the
 * caller already resolved, so it is used exactly as given, never re-prefixed.
 * And when even this resolves wrong, the runtime warns with the URL it tried,
 * so the blank-icon case stays diagnosable rather than silent.
 */
const base = import.meta.env.BASE_URL || '/'

const spriteFromModuleUrl = () => {
  try {
    const path = new URL(import.meta.url).pathname
    const marker = path.indexOf('/assets/')
    if (marker === -1) return null

    return `${path.slice(0, marker)}/assets/wayne-ui/icons.svg`
  } catch {
    return null
  }
}

export const DEFAULT_SPRITE =
  base !== '/'
    ? `${base.endsWith('/') ? base : `${base}/`}assets/wayne-ui/icons.svg`
    : (spriteFromModuleUrl() ?? '/assets/wayne-ui/icons.svg')

export function useSprite() {
  return inject(spriteKey, DEFAULT_SPRITE)
}
