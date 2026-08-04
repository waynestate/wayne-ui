/**
 * WayneUI for Vue 3.
 *
 * Every component here emits the class names defined in
 * @waynestate/wayne-ui-css, and nothing in this package styles anything.
 * That is what keeps the Vue, Blade, raw-PHP and static-HTML paths rendering
 * the same markup rather than four things that merely resemble each other.
 *
 * Import the stylesheet once in your application entry:
 *
 *   import '@waynestate/wayne-ui-css'          // internal application
 *   import '@waynestate/wayne-ui-css/official' // publicly accessible site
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
