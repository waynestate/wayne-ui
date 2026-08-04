<script setup>
/**
 * An inline message about the page or the last action.
 *
 * Meaning is carried three ways (the icon, the status word, and the colour)
 * so it survives for anyone who cannot distinguish the hues (1.4.1). The status
 * word is visually hidden when a title is given, because the title is already
 * doing that job on screen; without a title it is the only thing separating
 * "success" from "danger" for a screen reader.
 *
 * `role` follows severity. `alert` interrupts whatever is being read, which is
 * right for a failure the user must deal with and wrong for "your tuition has
 * been assessed", so everything below `danger` is a polite `status`.
 */
import { computed } from 'vue'
import Icon from './Icon.vue'

const ICONS = {
  info: 'info',
  success: 'circle-check',
  warning: 'triangle-alert',
  danger: 'circle-alert',
}

const WORDS = {
  info: 'Information',
  success: 'Success',
  warning: 'Warning',
  danger: 'Error',
}

const props = defineProps({
  /** `info` | `success` | `warning` | `danger`. */
  variant: { type: String, default: 'info' },
  title: { type: String, default: '' },
  /** Overrides the derived `alert`/`status` role, e.g. `''` for static content. */
  role: { type: String, default: '' },
})

const icon = computed(() => ICONS[props.variant] ?? ICONS.info)
const word = computed(() => WORDS[props.variant] ?? WORDS.info)
const resolvedRole = computed(() =>
  props.role !== '' ? props.role || undefined : props.variant === 'danger' ? 'alert' : 'status',
)
</script>

<template>
  <div class="wsu-alert" :class="`wsu-alert--${variant}`" :role="resolvedRole">
    <Icon :name="icon" />
    <div class="wsu-alert__body">
      <span class="wsu-sr-only">{{ word }}:</span>
      <p v-if="title" class="wsu-alert__title">{{ title }}</p>
      <slot />
    </div>
  </div>
</template>
