<script setup>
/**
 * The internal application template, assembled.
 *
 * This is the whole of the WSU chrome in one file: the environment ribbon, the
 * compact bar, the section sidebar, the footer, and the skip link that has to
 * come before all of them. Wrap a page in it and the page gets the layout,
 * the landmarks and the keyboard behavior without composing anything.
 *
 *   internal application  ->  compact bar, shield only, full-bleed   (this file)
 *   publicly accessible   ->  official masthead and footer, 1200px
 *
 * The frame itself comes from AppShell in @waynestate/wayne-ui-vue: the
 * four-row grid, `<main tabindex="-1">`, and the drawer and theme runtime.
 * Nothing structural is reimplemented here, because the same grid has to render
 * identically from Blade and from plain HTML.
 *
 * Two details that look like details and are not:
 *
 *   - SkipLink is outside AppShell. It must be the first focusable thing in the
 *     document (2.4.1); inside the shell it would land after the ribbon and the
 *     bar in the tab order, which is a bypass block that bypasses nothing.
 *   - `mainId` and SkipLink's `target` are the same string. AppShell's `<main>`
 *     carries `tabindex="-1"` so the jump moves focus rather than only
 *     scrolling to it.
 *
 * A third, easy to miss: the bar's own `nav` is hidden below the medium
 * breakpoint, and the drawer is the one place left to reach it there. This
 * file repeats `nav` into the sidebar's `primary-nav` slot itself, so a
 * consumer who only sets `nav` and `groups` still has working navigation at
 * every width, not just where the bar is docked.
 */
import { AppShell, Icon, SkipLink } from '@waynestate/wayne-ui-vue'
import WsuAppBar from './WsuAppBar.vue'
import WsuEnvRibbon from './WsuEnvRibbon.vue'
import WsuFooter from './WsuFooter.vue'
import WsuSidebar from './WsuSidebar.vue'

defineProps({
  /** The tool's name, shown in the bar. */
  title: { type: String, default: 'Wayne State application' },
  /** Primary navigation. `[{ label, href, current }]`. */
  nav: { type: Array, default: () => [] },
  /** Sidebar groups. `[{ heading, items }]`. An empty list drops the column. */
  groups: { type: Array, default: () => [] },
  /** Names the sidebar landmark: "Sections", "Filters", never "Navigation". */
  sidebarLabel: { type: String, default: 'Sections' },
  /** Signed-in user. */
  user: { type: String, default: '' },
  /** `RouterLink` or Inertia's `Link`, so the sidebar keeps client-side routing. */
  linkAs: { type: [String, Object, Function], default: 'a' },
  /** Must match the SkipLink target; AppShell puts it on `<main>`. */
  mainId: { type: String, default: 'main' },
})

/** One id, shared by the bar's menu button and the drawer it opens. */
const drawerId = 'app-sidebar'
</script>

<template>
  <SkipLink :target="mainId" />

  <AppShell :main-id="mainId" :sidebar="groups.length > 0">
    <template #ribbon>
      <slot name="ribbon"><WsuEnvRibbon /></slot>
    </template>

    <template #bar>
      <slot name="bar">
        <WsuAppBar :title="title" :nav="nav" :user="user" :drawer="drawerId">
          <template v-if="$slots.actions" #actions>
            <slot name="actions" />
          </template>
        </WsuAppBar>
      </slot>
    </template>

    <template v-if="groups.length" #sidebar>
      <slot name="sidebar">
        <WsuSidebar
          :id="drawerId"
          :label="sidebarLabel"
          :groups="groups"
          :link-as="linkAs"
        >
          <template v-if="nav.length" #primary-nav>
            <li v-for="item in nav" :key="item.href + item.label">
              <component
                :is="linkAs"
                class="wsu-sidebar__link"
                :href="item.href"
                :aria-current="item.current ? 'page' : undefined"
              >
                <Icon v-if="item.icon" :name="item.icon" />
                {{ item.label }}
              </component>
            </li>
          </template>
        </WsuSidebar>
      </slot>
    </template>

    <template #footer>
      <slot name="footer"><WsuFooter /></slot>
    </template>

    <slot />
  </AppShell>
</template>
