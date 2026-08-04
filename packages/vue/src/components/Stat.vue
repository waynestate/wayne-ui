<script setup>
/**
 * A single headline figure.
 *
 * Label first in the DOM, value second, so the two are read in the order that
 * makes sense: "Credits enrolled, 12" rather than "12, credits enrolled". The
 * stylesheet does not reorder them, because a CSS-only reordering would leave
 * the reading order and the visual order disagreeing (1.3.2).
 */
defineProps({
  label: { type: String, default: '' },
  value: { type: [String, Number], default: '' },
})
</script>

<template>
  <div class="wsu-stat">
    <span class="wsu-stat__label"><slot name="label">{{ label }}</slot></span>
    <span class="wsu-stat__value"><slot>{{ value }}</slot></span>
  </div>
</template>
