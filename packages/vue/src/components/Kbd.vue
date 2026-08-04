<script setup>
/**
 * A literal key or shortcut, `<Kbd>Esc</Kbd>` or `<Kbd>&#8984;K</Kbd>`.
 *
 * No state and nothing to wire up: `<kbd>` already carries the right
 * semantics, so this exists only to give it the key-cap look every consumer
 * path shares. Always real, readable content, never aria-hidden: AppSearch's
 * own hotkey glyph is decorative and is styled the same way without being
 * this component, precisely so the two are never confused with one another
 * in the markup contract. See .wsu-app-bar__search-hint in chrome.css.
 */
</script>

<template>
  <kbd class="wsu-kbd"><slot /></kbd>
</template>
