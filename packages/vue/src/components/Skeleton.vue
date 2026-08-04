<script setup>
/**
 * A loading placeholder.
 *
 * The shape itself is `aria-hidden`: a screen reader has nothing useful to say
 * about a grey rectangle, and announcing one per placeholder turns a loading
 * table into forty announcements. The status is carried once, politely, by a
 * visually hidden live region beside it, which is the whole reason this is a
 * component rather than a div with a class.
 *
 * Set `label` to an empty string on all but the first skeleton in a group so
 * the region is announced once for the group rather than per placeholder.
 *
 * The pulse animation is collapsed to near-instant by the global
 * prefers-reduced-motion rule in base.css, so it needs no handling here.
 */
defineProps({
  /** Any CSS length. */
  width: { type: String, default: '100%' },
  height: { type: String, default: '1rem' },
  /** Announced while loading. Empty to stay silent. */
  label: { type: String, default: 'Loading' },
})
</script>

<template>
  <span
    class="wsu-skeleton"
    aria-hidden="true"
    :style="{ display: 'block', inlineSize: width, blockSize: height }"
  />
  <span v-if="label" class="wsu-sr-only" role="status">{{ label }}</span>
</template>
