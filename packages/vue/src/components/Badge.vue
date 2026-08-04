<script setup>
/**
 * A small status chip.
 *
 * The word inside is the status: the colour only reinforces it (1.4.1). A
 * badge whose content is a colour-coded dot with no text is not something this
 * component can produce, which is the point.
 *
 * Not interactive, and not announced on change. A badge that updates in place
 * and needs announcing belongs inside an Alert or a live region, not here.
 */
defineProps({
  /** `neutral` | `brand` | `accent` | `success` | `danger`. */
  variant: { type: String, default: 'neutral' },
})
</script>

<template>
  <span class="wsu-badge" :class="`wsu-badge--${variant}`">
    <slot />
  </span>
</template>
