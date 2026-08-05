/**
 * The Vue plugin.
 *
 *   import WayneUI from '@waynestate/wayne-ui-vue'
 *   app.use(WayneUI, { sprite: '/assets/wayne-ui/icons.svg' })
 *
 * Registers every component globally under a prefix. A prefix rather than the
 * bare names because `Footer`, `Dialog`, `Input` and `Select` all collide with
 * something, either a real HTML element or a component the application already
 * has, and a silent collision with a native element is a very confusing thing
 * to debug. `Wsu` is the default; pass `prefix: ''` to opt out.
 *
 * Global registration is optional. Importing the named exports per file works
 * exactly the same and tree-shakes, which is what a Vite application should
 * prefer; the plugin exists for Blade-adjacent setups where components are used
 * from templates that no bundler analyzes.
 */
import * as components from './components/index.js'
import { DEFAULT_SPRITE, spriteKey } from './composables/sprite.js'

export function install(app, options = {}) {
  const { prefix = 'Wsu', sprite = DEFAULT_SPRITE, components: only = null } = options

  // The icon sprite lives at a different URL in every application: provided
  // once here so no component has to hardcode a guess. See composables/sprite.js.
  app.provide(spriteKey, sprite)

  // Also published on <html>, in the same data-wsu-* vocabulary the rest of
  // the runtime uses. @waynestate/wayne-ui-css/theme is what fetches and
  // injects the sprite so a cross-origin <use> (a CDN deployment) can be
  // rewritten to a same-document reference, and it has no other way to learn
  // the URL every <Icon> was just given. Left alone if the document already
  // carries the attribute, a Blade layout sharing the same page might have set
  // it, so the two configuration paths cannot fight over it.
  if (typeof document !== 'undefined' && !document.documentElement.hasAttribute('data-wsu-sprite')) {
    document.documentElement.setAttribute('data-wsu-sprite', sprite)
  }

  for (const [name, component] of Object.entries(components)) {
    if (only && !only.includes(name)) continue
    app.component(`${prefix}${name}`, component)
  }
}

export const WayneUI = { install }

export default WayneUI
