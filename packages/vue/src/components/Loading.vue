<script setup>
/**
 * An in-progress marker with a text label beside it.
 *
 * The same division of labour as StatusDot: the spinner is decorative and
 * `aria-hidden`, the word is what tells anyone, sighted or not, what is
 * happening (1.4.1). `role="status"` makes the whole thing a polite live
 * region, so replacing the label ("Loading courses…" to "3 courses found")
 * is announced without moving focus.
 */
defineProps({
  label: { type: String, required: true },
  /** `brand` | `accent` | `success` | `danger`. */
  variant: { type: String, default: 'brand' },
})
</script>

<template>
  <span class="wsu-loading" :class="`wsu-loading--${variant}`" role="status">
    <span class="wsu-loading__spinner" aria-hidden="true" />
    {{ label }}
  </span>
</template>
