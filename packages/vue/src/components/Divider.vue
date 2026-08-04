<script setup>
/**
 * A rule between blocks of content, with an optional label.
 *
 * `role="separator"` rather than `<hr>`: `<hr>` cannot contain the label, so a
 * divider reading "OR" between two sign-in paths would have to paint the word
 * as a pseudo-element, which puts it in front of sighted users and nowhere in
 * the accessibility tree. The label is real slot content instead.
 */
defineProps({
  vertical: { type: Boolean, default: false },
})
</script>

<template>
  <div
    class="wsu-divider"
    :class="{ 'wsu-divider--vertical': vertical }"
    role="separator"
    :aria-orientation="vertical ? 'vertical' : undefined"
  >
    <slot />
  </div>
</template>
