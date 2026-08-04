<script setup>
import { Icon } from '@waynestate/wayne-ui-vue'

/**
 * The bar's own navigation, repeated inside the drawer.
 *
 * `.wsu-app-bar__nav` is `display: none` below the medium breakpoint, and
 * Sidebar's `primary-nav` slot is where the design system puts those links at
 * that width: the drawer is the only other place on the page a reader can
 * reach at 320px, so it is where Components, Templates, Tokens, Docs and
 * Accessibility have to live too, on every page, not only the three that
 * already had a sidebar for something else.
 *
 * One component rather than five copies of the same `<li>` markup, so the
 * five pages using it cannot drift from each other the way the site itself
 * once drifted from its own answer.
 */
defineProps({
  /** `navFor(current)` from src/lib/site.mjs: `[{ label, href, icon, current }]`. */
  items: { type: Array, required: true },
})
</script>

<template>
  <li v-for="item in items" :key="item.href + item.label">
    <a
      class="wsu-sidebar__link"
      :href="item.href"
      :aria-current="item.current ? 'page' : undefined"
    >
      <Icon v-if="item.icon" :name="item.icon" />
      {{ item.label }}
    </a>
  </li>
</template>
