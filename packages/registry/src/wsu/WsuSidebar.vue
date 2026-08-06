<script setup>
/**
 * Section navigation, docked above the medium breakpoint and an overlay drawer
 * below it.
 *
 * Groups are data rather than markup so that the heading, the list and the
 * `aria-labelledby` that ties them together cannot be wired up wrongly by hand.
 * Each group is `{ heading, items }`, and each item is
 * `{ label, href, icon, current, children }`.
 *
 * `linkAs` is the reason this file is yours to own: an application with a
 * router passes `RouterLink` (or Inertia's `Link`) and keeps client-side
 * navigation, without the design system taking a dependency on either.
 *
 * The `primary-nav` slot is forwarded to the real Sidebar unchanged. It exists
 * because the app bar's own nav is hidden below the medium breakpoint with
 * nothing standing in for it: this drawer is the only other place on the page
 * at that width, so the same links belong here too, or they are gone below
 * 768px for anyone who cannot reach a docked bar. WsuAppShell fills this in
 * for you from its own `nav` prop; pass it by hand here when you use
 * WsuSidebar on its own.
 */
import { Sidebar, SidebarNav } from '@waynestate/wayne-ui-vue'

defineProps({
  /** Must match WsuAppBar's `drawer`. */
  id: { type: String, default: 'app-sidebar' },
  /**
   * Names the landmark. "Sections" or "Filters", never "Navigation". The role
   * is already announced, so `aria-label="Navigation"` produces "Navigation
   * navigation".
   */
  label: { type: String, default: 'Sections' },
  /** `[{ heading, items }]`. */
  groups: { type: Array, default: () => [] },
  /** e.g. `RouterLink` or Inertia's `Link`. Receives the href as `href`. */
  linkAs: { type: [String, Object, Function], default: 'a' },
})
</script>

<template>
  <Sidebar :id="id" :label="label">
    <template v-if="$slots['primary-nav']" #primary-nav>
      <slot name="primary-nav" />
    </template>

    <slot>
      <SidebarNav
        v-for="group in groups"
        :key="group.heading"
        :heading="group.heading"
        :items="group.items"
        :link-as="linkAs"
      />
    </slot>
  </Sidebar>
</template>
