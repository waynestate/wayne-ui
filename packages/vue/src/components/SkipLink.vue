<script setup>
/**
 * WCAG 2.4.1 bypass block.
 *
 * Must be the first focusable thing in the document, so it belongs immediately
 * inside <body> and outside AppShell: putting it inside the shell would place
 * it after the environment ribbon and the app bar in some layouts.
 *
 * The target needs `tabindex="-1"` for the jump to actually move focus rather
 * than only scroll; AppShell's <main> carries it for exactly this reason.
 */
defineProps({
  /** id of the element to jump to. */
  target: { type: String, default: 'main' },
})
</script>

<template>
  <a class="wsu-skip-link" :href="`#${target}`">
    <slot>Skip to main content</slot>
  </a>
</template>
