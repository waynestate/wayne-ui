/**
 * The shared `wayneUi` prop, reshaped for the Vue components.
 *
 * HandleWayneUi shares the server's vocabulary: a nav item has a `url`, a crumb
 * has a `url` and a `current` flag. The Vue components take `href`, because that
 * is what an anchor takes and what Inertia's <Link> takes. Two small mappings,
 * written once here rather than inline in both pages.
 *
 * The `current` flag is the server's answer and is used as given. Only the
 * server knows the route name; a component comparing window.location.pathname
 * gets it wrong for every route with a parameter, and gets it differently wrong
 * from the Blade components, which is exactly the drift the middleware exists to
 * prevent.
 */

/** `[{ label, url, icon, current }]` -> `[{ label, href, icon, current }]`. */
export function toLinks(items) {
  return (items ?? []).map((item) => ({
    label: item.label,
    href: item.url ?? '#',
    icon: item.icon ?? undefined,
    current: Boolean(item.current),
  }))
}

/** `[{ heading, items }]`, one level deep, which is all the sidebar styles. */
export function toGroups(groups) {
  return (groups ?? []).map((group) => ({
    heading: group.heading ?? '',
    items: toLinks(group.items),
  }))
}

/**
 * The trail. The last crumb has no url, and Breadcrumbs renders the last entry
 * as the current page regardless, which is the same rule the Blade component
 * follows: a link to the page you are already on is a link that does nothing.
 */
export function toCrumbs(crumbs) {
  return (crumbs ?? []).map((crumb) => ({
    label: crumb.label,
    href: crumb.url ?? undefined,
  }))
}
