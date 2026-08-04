<script setup>
/**
 * A set of disclosures, each a native `<details>`.
 *
 * The browser already maintains the open state and exposes `<summary>` with
 * an implicit button role and `aria-expanded` derived from `[open]`, so this
 * needs no script and no `data-wsu-*` hook on any of the four paths, unlike
 * `Tabs`, which has to implement the APG pattern itself because no element
 * gives it that for free.
 *
 * Uncontrolled by design: each item's `open` prop only sets its initial
 * state, the same as the native attribute would. A v-model here would mean
 * re-rendering the DOM element the browser itself just toggled, racing the
 * one thing already working correctly.
 */
import Icon from './Icon.vue'

defineProps({
  /** `[{ id, summary, open }]`. Content for each item comes from the slot named after its `id`. */
  items: { type: Array, default: () => [] },
})
</script>

<template>
  <div class="wsu-accordion">
    <details v-for="item in items" :key="item.id" class="wsu-accordion__item" :open="item.open || undefined">
      <summary class="wsu-accordion__summary">
        {{ item.summary }}
        <Icon name="chevron-down" class="wsu-accordion__icon" />
      </summary>
      <div class="wsu-accordion__panel">
        <slot :name="item.id" :item="item" />
      </div>
    </details>
  </div>
</template>
