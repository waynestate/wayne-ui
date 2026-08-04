<script setup>
/**
 * One notification.
 *
 * `role` follows severity for the same reason Alert's does: `alert` interrupts,
 * `status` waits its turn. A toast that says "saved" should not cut across
 * whatever the user was reading.
 *
 * The dismiss button is a real button with a name, not an × glyph: an icon
 * with no accessible name is a control a screen reader announces as "button".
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
  variant: { type: String, default: 'info' },
  title: { type: String, default: '' },
  message: { type: String, default: '' },
  dismissLabel: { type: String, default: 'Dismiss notification' },
})

defineEmits(['dismiss'])

const icon = computed(() => ICONS[props.variant] ?? ICONS.info)
const word = computed(() => WORDS[props.variant] ?? WORDS.info)
</script>

<template>
  <div
    class="wsu-toast"
    :class="`wsu-alert--${variant}`"
    :role="variant === 'danger' ? 'alert' : 'status'"
  >
    <Icon :name="icon" />
    <div class="wsu-alert__body">
      <span class="wsu-sr-only">{{ word }}:</span>
      <p v-if="title" class="wsu-alert__title">{{ title }}</p>
      <slot>{{ message }}</slot>
    </div>
    <button
      class="wsu-btn wsu-btn--icon wsu-btn--ghost wsu-btn--sm"
      type="button"
      @click="$emit('dismiss')"
    >
      <span class="wsu-sr-only">{{ dismissLabel }}</span>
      <Icon name="x" />
    </button>
  </div>
</template>
