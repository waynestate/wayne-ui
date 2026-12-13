/**
 * Hand-written declarations for @waynestate/wayne-ui-css's export map.
 *
 * There is no TypeScript, and nothing to infer one from: this package ships a
 * stylesheet built by build.mjs and a plain-JS runtime with no build step of
 * its own. What a `vue-tsc -b` consumer needs is for every entry in
 * package.json's "exports" to resolve to *something* under a "types"
 * condition, including the CSS files that are imported only for their side
 * effect and expose no bindings at all.
 *
 * One file, one `declare module` per subpath, referenced from every "types"
 * condition in package.json. Ambient module declarations apply to the whole
 * program once this file is part of it, no matter which subpath actually
 * pulled it in, so a single file can stand in for the entire export map
 * instead of one .d.ts per CSS file.
 *
 * `/theme`'s exports are typed from what packages/css/src/theme.js actually
 * exports, kept honest rather than complete: the parameter names match the
 * source, `root` is typed as the DOM node the runtime actually expects
 * rather than widened to `any`, and nothing is asserted here that the
 * runtime does not really do.
 */

declare module '@waynestate/wayne-ui-css' {}
declare module '@waynestate/wayne-ui-css/daisy' {}
declare module '@waynestate/wayne-ui-css/shadcn' {}
declare module '@waynestate/wayne-ui-css/official' {}
declare module '@waynestate/wayne-ui-css/dist/wayne-ui.css' {}
declare module '@waynestate/wayne-ui-css/dist/wayne-ui-official.css' {}

declare module '@waynestate/wayne-ui-css/theme' {
  /** The two theme names the runtime knows: light and dark. */
  export type Theme = 'wsu' | 'wsu-dark'

  /**
   * The theme that should currently apply: the stored preference if there is
   * one, otherwise the operating system's preference, otherwise light.
   */
  export function resolveTheme(): Theme

  /**
   * Apply a theme to the document: the `[data-theme]` attribute daisyUI
   * reads, the `.dark`/`.light` classes Tailwind and shadcn-vue read,
   * `color-scheme`, and a `wsu:themechange` event other code can listen for.
   */
  export function applyTheme(theme: Theme): void

  /** Persist a theme choice to storage and apply it. */
  export function setTheme(theme: Theme): void

  /** Flip between the two themes, persist and apply the result, and return it. */
  export function toggleTheme(): Theme

  /**
   * Fetch and inject the icon sprite if that has not already happened, then
   * rewrite `<use>` elements under `root` that point at it to a
   * same-document reference.
   */
  export function initSprite(root?: Document | Element): void

  /**
   * Wire every behavior this module owns (theme toggles, the drawer, the
   * error summary, search, tables, tabs, carousels, code blocks, countdowns,
   * rotators, toasts) plus the icon sprite, scoped to `root`.
   */
  export function init(root?: Document | Element): void

  /**
   * Close every open drawer inside `root` (the whole document by default) and
   * give back what it held: the inert page behind it and the scroll lock.
   * Focus is left where it is. Call it before removing a drawer's markup.
   */
  export function releaseDrawers(root?: Document | Element): void

  const theme: {
    init: typeof init
    setTheme: typeof setTheme
    toggleTheme: typeof toggleTheme
    applyTheme: typeof applyTheme
    resolveTheme: typeof resolveTheme
    releaseDrawers: typeof releaseDrawers
  }

  export default theme
}
