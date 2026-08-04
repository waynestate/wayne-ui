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

/** Matches where `php artisan wayne-ui:install` and the docs both put it. */
export const DEFAULT_SPRITE = '/assets/wayne-ui/icons.svg'

export function useSprite() {
  return inject(spriteKey, DEFAULT_SPRITE)
}
