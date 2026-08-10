/**
 * Take the sidebar's group titles out of the page's heading outline.
 *
 * VPSidebarItem renders a real `h${depth + 2}` for any item that has children,
 * unconditionally: `collapsed` only decides whether the group is collapsible,
 * not what tag its title gets. The sidebar sits in the DOM before `<main>`, so
 * "Getting started" and "Reference" land as h2 elements before the page's own
 * h1 on every page that has a sidebar, which is every page on this site. A
 * screen reader user jumping by heading meets two section titles from the
 * navigation before they meet the page they came for.
 *
 * `VPSidebarItem.vue` is not exported by `vitepress/theme`, so there is no
 * component to swap in. Forking it means vendoring the sidebar's collapse
 * state, its active-link tracking and its own keyboard handling to change one
 * tag name. `role="presentation"` does the same job from outside: it takes the
 * element out of the accessibility tree's heading role while leaving the tag,
 * the text and the bold styling `.text` already gives it exactly as they are.
 * Nothing here binds a `role` to these elements, so setting one is not a value
 * Vue's own render is fighting to keep.
 *
 * Re-run on every navigation. The sidebar swaps to a different config, and
 * sometimes a different component instance, when the route crosses from one
 * top-level section to another, so what needs the attribute is not fixed from
 * one page to the next.
 */
export function demoteSidebarGroupHeadings() {
  for (const el of document.querySelectorAll('.VPSidebarItem.level-0 > .item > .text')) {
    if (/^H[1-6]$/.test(el.tagName)) el.setAttribute('role', 'presentation')
  }
}
