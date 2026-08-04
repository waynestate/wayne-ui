<script setup>
/**
 * A determinate progress bar.
 *
 * `<progress>` already tells assistive technology its role and current value;
 * what it cannot supply on its own is what the number means, so `label` is
 * required. "Progress bar, 40 percent" with nothing to say 40 percent of WHAT
 * is worse than silence.
 *
 * Leaving `value` unset renders the browser's native indeterminate state,
 * for a wait whose length nobody knows yet.
 */
defineProps({
  /** Omit for an indeterminate bar. */
  value: { type: [Number, String], default: undefined },
  max: { type: [Number, String], default: 100 },
  label: { type: String, required: true },
  /** `brand` | `accent` | `success` | `danger`. */
  variant: { type: String, default: 'brand' },
})
</script>

<template>
  <progress
    class="wsu-progress"
    :class="`wsu-progress--${variant}`"
    :value="value"
    :max="max"
    :aria-label="label"
  >
    {{ value }}%
  </progress>
</template>
