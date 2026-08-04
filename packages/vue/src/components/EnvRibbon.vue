<script setup>
/**
 * Non-production banner.
 *
 * WayneUI 1.x signalled this by recolouring the whole navbar maroon, which is
 * information by colour alone (1.4.1). Here the colour stays as the familiar
 * cue but the strip says what it means in words, and `role="status"` announces
 * it politely once, not `role="alert"`, which would interrupt whatever the
 * screen reader was reading to shout about the deployment environment.
 *
 * Renders nothing in production, so a layout can include it unconditionally
 * and let the environment variable decide.
 */
import { computed } from 'vue'
import Icon from './Icon.vue'

const props = defineProps({
  /** Typically `import.meta.env.MODE` or the Laravel APP_ENV value. */
  environment: { type: String, default: 'production' },
  /** Overrides the generated wording. */
  label: { type: String, default: '' },
  /** Environments considered live. Anything not listed shows the ribbon. */
  production: { type: Array, default: () => ['production', 'prod'] },
})

const visible = computed(() => !props.production.includes(props.environment.toLowerCase()))
const text = computed(
  () => props.label || `${props.environment}: data here is not real`,
)
</script>

<template>
  <div v-if="visible" class="wsu-env-ribbon" role="status">
    <Icon name="triangle-alert" />
    <slot>{{ text }}</slot>
  </div>
</template>
