<script setup>
/**
 * A person, as a photo or as initials.
 *
 * Always named, never decorative: an avatar identifies someone, so `name` is
 * required either way. A photo carries the name in its `alt`; initials carry
 * it in `aria-label` on the avatar itself, because two capital letters read
 * aloud as two letters are not the name they stand for.
 */
import { computed } from 'vue'

const props = defineProps({
  name: { type: String, required: true },
  src: { type: String, default: '' },
  /** `sm` | `md` | `lg`. */
  size: { type: String, default: 'md' },
})

const initials = computed(() =>
  props.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase(),
)
</script>

<template>
  <span
    class="wsu-avatar"
    :class="{ 'wsu-avatar--sm': size === 'sm', 'wsu-avatar--lg': size === 'lg' }"
    v-bind="src ? {} : { role: 'img', 'aria-label': name }"
  >
    <img v-if="src" class="wsu-avatar__image" :src="src" :alt="name" />
    <template v-else>{{ initials }}</template>
  </span>
</template>
