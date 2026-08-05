/**
 * WayneUI for Vue 3.
 *
 * Every component here emits the class names defined in
 * @waynestate/wayne-ui-css, and nothing in this package styles anything.
 * That is what keeps the Vue, Blade, raw-PHP and static-HTML paths rendering
 * the same markup rather than four things that merely resemble each other.
 *
 * Import the stylesheet once in your application entry. This line is
 * required either way:
 *
 *   import '@waynestate/wayne-ui-css'
 *
 * If the public can reach the page, also import the official chrome
 * overlay, after the line above and never instead of it; on its own it
 * renders almost no styling at all.
 *
 *   import '@waynestate/wayne-ui-css/official'
 */

/* Components, the same list the plugin registers globally. */
export * from './components/index.js'

/* Theme switching and the chrome runtime, delegating to wayne-ui-css/theme. */
export {
  applyTheme,
  init as initChrome,
  resolveTheme,
  setTheme,
  toggleTheme,
  useChromeRuntime,
  useTheme,
  DARK,
  LIGHT,
} from './composables/theme.js'

/* Laravel/Inertia validation errors. */
export {
  formErrorsKey,
  normalizeErrors,
  provideFormErrors,
  useFieldError,
} from './composables/errors.js'

export { fieldProps, useField } from './composables/field.js'

export {
  dismissToast,
  pauseToasts,
  pushToast,
  resumeToasts,
  useToasts,
} from './composables/toasts.js'

export { DEFAULT_SPRITE, spriteKey, useSprite } from './composables/sprite.js'

export { default, install, WayneUI } from './plugin.js'
