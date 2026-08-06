<script setup>
/**
 * What a list looks like when there is nothing in it.
 *
 * Worth a component because the alternative, rendering nothing, leaves a
 * screen reader user unable to tell an empty result from a failed one. The
 * message says which, and the action says what to do about it.
 *
 * `role="status"` defaults on, matching the Blade component's own `live`
 * default, so a filter or search that empties a list announces the result the
 * same way on every path rather than only on Blade. Set `live` false for an
 * empty state present at first render, where there is nothing to announce and
 * nobody has just done anything that produced silence.
 */
import Icon from './Icon.vue'

defineProps({
  /** Sprite name, without the `wsu-` prefix. Decorative; the message carries the meaning. */
  icon: { type: String, default: '' },
  message: { type: String, default: '' },
  /** Announces the empty result via role="status". Off for one already on screen at load. */
  live: { type: Boolean, default: true },
})
</script>

<template>
  <div class="wsu-empty" :role="live ? 'status' : undefined">
    <!-- Display size: here the glyph is the illustration, not a marker beside a
         label. `.wsu-icon--lg` rather than an inline style, so the Blade and
         static paths emit the same markup. -->
    <Icon v-if="icon" :name="icon" class="wsu-icon--lg" />
    <p><slot>{{ message }}</slot></p>
    <slot name="action" />
  </div>
</template>
