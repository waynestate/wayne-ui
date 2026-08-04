<script setup>
/**
 * Breadcrumb trail.
 *
 * Two details do most of the accessibility work here:
 *
 *   - The last crumb is a <span aria-current="page">, not a link. Linking the
 *     page you are already on is a navigation dead end, and aria-current is
 *     what tells a screen reader where the trail ends.
 *   - The separators are aria-hidden icons between the items. WayneUI 1.x put
 *     "/" in the markup as text, so every crumb was read out as
 *     "Home slash Registration slash Select courses".
 */
import Icon from './Icon.vue'

defineProps({
  /** `[{ label, href }]`, root first. The last entry is treated as the current page. */
  items: { type: Array, default: () => [] },
  label: { type: String, default: 'Breadcrumb' },
  linkAs: { type: [String, Object, Function], default: 'a' },
})
</script>

<template>
  <nav class="wsu-breadcrumbs" :aria-label="label">
    <ol class="wsu-breadcrumbs__list">
      <li v-for="(item, index) in items" :key="item.label + index" class="wsu-breadcrumbs__item">
        <template v-if="index < items.length - 1">
          <component :is="linkAs" class="wsu-breadcrumbs__link" :href="item.href">
            {{ item.label }}
          </component>
          <Icon name="chevron-right" class="wsu-breadcrumbs__separator" />
        </template>
        <span v-else aria-current="page">{{ item.label }}</span>
      </li>
    </ol>
  </nav>
</template>
