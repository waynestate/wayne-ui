/**
 * Theme and chrome runtime, borrowed rather than rebuilt.
 *
 * Everything here delegates to @waynestate/wayne-ui-css/theme: the same
 * module the static-HTML and raw-PHP paths load. A Vue reimplementation would
 * be a second definition of "what does the drawer do on Escape", and the two
 * would diverge on the first bug fix that only landed in one of them.
 *
 * What this file adds is the Vue-shaped seam: a ref that tracks the current
 * theme so a template can react to it, and a mount-time hook that wires up the
 * data-attribute behavior for markup Vue has only just put in the document.
 */
import { computed, onBeforeUnmount, onMounted, onUnmounted, readonly, ref } from 'vue'
import {
  applyTheme,
  init,
  releaseDrawers,
  resolveTheme,
  setTheme,
  toggleTheme,
} from '@waynestate/wayne-ui-css/theme'

export { applyTheme, init, resolveTheme, setTheme, toggleTheme }

export const LIGHT = 'wsu'
export const DARK = 'wsu-dark'

/**
 * Reactive access to the current theme.
 *
 * Reads from the same storage/OS resolution the plain-JS runtime uses and
 * listens for the `wsu:themechange` event that runtime dispatches, so a theme
 * switched from a Blade-rendered control on the same page still updates a Vue
 * component watching this ref.
 */
export function useTheme() {
  const theme = ref(typeof document === 'undefined' ? LIGHT : resolveTheme())
  const sync = () => {
    theme.value = resolveTheme()
  }

  onMounted(() => document.documentElement.addEventListener('wsu:themechange', sync))
  onUnmounted(() => document.documentElement.removeEventListener('wsu:themechange', sync))

  return {
    theme: readonly(theme),
    isDark: computed(() => theme.value === DARK),
    set: (value) => {
      setTheme(value)
      sync()
    },
    toggle: () => {
      toggleTheme()
      sync()
    },
  }
}

/**
 * Wire the data-attribute runtime for a freshly mounted subtree.
 *
 * The timing here is the whole point. wayne-ui-css/theme bootstraps itself on
 * DOMContentLoaded, and a Vue app mounted from a `<script type="module">` runs
 * *before* that event fires. If we also called init() on mount, every drawer
 * toggle and theme button would end up with two click listeners: the drawer
 * would open and immediately close, and the theme would flip twice to no
 * visible effect. That class of bug is invisible in a unit test and obvious to
 * the first person who clicks the menu.
 *
 * So: while the document is still loading, we leave it to the runtime's own
 * bootstrap. Once it has loaded (an SPA route change, a lazily rendered
 * layout, a component mounted in response to a click) the runtime has already
 * had its one pass and anything new needs wiring, so we do it, scoped to the
 * element that just appeared.
 *
 * Unmounting is the other half. A drawer open when its subtree goes away (an
 * Inertia visit from a link inside it is the everyday case) has inerted
 * everything outside the app's own mount point, and only the runtime's close()
 * knows what it touched. So the subtree's open drawers are closed just before
 * Vue removes them, while they are still in the document to be found.
 */
export function useChromeRuntime(rootRef) {
  onMounted(() => {
    if (typeof document === 'undefined') return
    if (document.readyState === 'loading') return
    init(rootRef?.value ?? document)
  })

  onBeforeUnmount(() => {
    if (typeof document === 'undefined') return
    // A missing ref releases every open drawer rather than none: a page with
    // no root to scope to is the page being replaced.
    releaseDrawers(rootRef?.value ?? document)
  })
}
