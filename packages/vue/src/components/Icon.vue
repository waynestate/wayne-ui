<script setup>
/**
 * An icon from the WayneUI sprite.
 *
 * Decorative by default. An icon that repeats the text next to it and is also
 * announced gives a screen reader user the same word twice, so `aria-hidden`
 * is the default and a name has to be asked for, the opposite of the usual
 * arrangement, because the common case is the decorative one.
 *
 * When `label` is given the element becomes `role="img"` with a <title>. The
 * role is required: an <svg> without it is exposed inconsistently across
 * browser and screen-reader pairings, and in some it is skipped entirely.
 */
import { computed, useId } from 'vue'
import { useSprite } from '../composables/sprite.js'

const props = defineProps({
  /** Sprite symbol without the `wsu-` prefix, e.g. `menu`, `triangle-alert`. */
  name: { type: String, required: true },
  /** Accessible name. Omit for decorative icons. */
  label: { type: String, default: '' },
})

const sprite = useSprite()
const titleId = useId()
const href = computed(() => `${sprite}#wsu-${props.name}`)
</script>

<template>
  <svg
    class="wsu-icon"
    :role="label ? 'img' : undefined"
    :aria-hidden="label ? undefined : 'true'"
    :aria-labelledby="label ? titleId : undefined"
  >
    <title v-if="label" :id="titleId">{{ label }}</title>
    <use :href="href" />
  </svg>
</template>
