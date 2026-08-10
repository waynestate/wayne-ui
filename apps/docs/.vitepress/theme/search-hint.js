/**
 * Hide the ⌘K hint from anything that is not looking at it.
 *
 * VPNavBarSearchButton.vue puts `aria-label="Search"` on the button itself,
 * which is right and does set the button's accessible name to "Search":
 * `getByRole('button', { name: 'Search' })` finds exactly one match. What
 * `aria-label` does not do is prune the button's children from the
 * accessibility tree, and Chromium's own tree still carries the kbd hint as
 * a child node, measured with `Accessibility.getFullAXTree` over CDP. A
 * screen reader in browse mode walks that tree object by object rather than
 * reading only the one computed name, so it meets the hint anyway: an
 * outside review of 2.0.7 reported hearing the "command K" text read out.
 *
 * `themeConfig.search.options.translations` reaches the button's text and its
 * `aria-label`, both already right, and nothing else the config surface
 * offers touches this. VPNavBarSearchButton.vue is not exported by
 * `vitepress/theme`, so there is no component to swap in for the one that
 * would render the hint with `aria-hidden` already on it. Setting the
 * attribute here after mount is the smaller change: one line, on an element
 * that already exists, rather than a forked component tracking VitePress's
 * own search markup.
 *
 * The button is part of the nav bar, not the routed page, so it is mounted
 * once and never recreated by navigation. Nothing here needs to run again.
 */
export function hideSearchShortcutHint() {
  document.querySelector('.DocSearch-Button-Keys')?.setAttribute('aria-hidden', 'true')
}
