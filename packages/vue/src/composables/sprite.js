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
 * READ THIS BEFORE RELYING ON IT. Vite replaces `import.meta.env.BASE_URL` with
 * a literal when it builds, so in the published bundle this resolves against
 * THIS package's base and not the consumer's: `dist/wayne-ui-vue.js` carries
 * `const base = "/"`. The prefixing below is therefore live for anybody
 * importing `@waynestate/wayne-ui-vue/src` and inert for everybody importing the
 * package normally, which is nearly everybody. A library cannot know its
 * consumer's base, so a subpath deployment has to pass `sprite` explicitly, as
 * the Vue guide says. The runtime warns with the URL it tried when the fetch
 * fails, which is what makes that discoverable rather than silent.
 *
 * This is only the fallback: an explicit `app.use(WayneUI, { sprite })` option,
 * or an explicit `mark` passed to a component that takes one, is an address the
 * caller already resolved, so it is used exactly as given, never re-prefixed.
 */
const base = import.meta.env.BASE_URL || '/'
export const DEFAULT_SPRITE = `${base.endsWith('/') ? base : `${base}/`}assets/wayne-ui/icons.svg`

export function useSprite() {
  return inject(spriteKey, DEFAULT_SPRITE)
}
