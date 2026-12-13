/**
 * The server half of the two pages that are prerendered: the front page and the overview.
 *
 * scripts/prerender.mjs builds this with Vite's SSR mode and calls `render` once per page at build
 * time, then writes the markup into the built HTML. That is what gives a reader without JavaScript,
 * a crawler and an agent the real page instead of an empty mount point. The browser still mounts a
 * fresh app over it (mount.js), so nothing here has to match the client's first render exactly.
 */
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import WayneUI from '@waynestate/wayne-ui-vue'

import Home from '../pages/Home.vue'
import Overview from '../pages/Overview.vue'

const PAGES = { home: Home, overview: Overview }

export async function render(name) {
  const page = PAGES[name]
  if (!page) throw new Error(`prerender: no page called "${name}"`)
  return renderToString(createSSRApp(page).use(WayneUI, { sprite: '/assets/wayne-ui/icons.svg' }))
}
