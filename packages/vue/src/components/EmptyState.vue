<script setup>
/**
 * What a list looks like when there is nothing in it.
 *
 * Worth a component because the alternative, rendering nothing, leaves a
 * screen reader user unable to tell an empty result from a failed one. The
 * message says which, and the action says what to do about it.
 */
import Icon from './Icon.vue'

defineProps({
  /** Sprite name, without the `wsu-` prefix. Decorative; the message carries the meaning. */
  icon: { type: String, default: '' },
  message: { type: String, default: '' },
})
</script>

<template>
  <div class="wsu-empty">
    <!-- Display size: here the glyph is the illustration, not a marker beside a
         label. `.wsu-icon--lg` rather than an inline style, so the Blade and
         static paths emit the same markup. -->
    <Icon v-if="icon" :name="icon" class="wsu-icon--lg" />
    <p><slot>{{ message }}</slot></p>
    <slot name="action" />
  </div>
</template>
