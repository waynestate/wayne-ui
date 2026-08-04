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
