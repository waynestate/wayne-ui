<script setup>
/**
 * Non-production banner.
 *
 * WayneUI 1.x signaled this by recoloring the whole navbar maroon, which is
 * information by color alone (1.4.1). Here the color stays as the familiar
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
  /**
   * Either a list of environment names considered live, or a plain boolean
   * saying whether this IS production.
   *
   * The boolean form exists because `HandleWayneUi::environment()` shares
   * exactly that: `'production' => Environment::isProduction()`. Binding the
   * documented shared props straight into this component, which is the obvious
   * thing to do on the Inertia path, used to throw
   * `props.production.includes is not a function` and take the page down. Two
   * halves of the same system disagreed about the type of a prop they share by
   * name, and nothing compared them.
   */
  production: {
    type: [Array, Boolean],
    default: () => ['production', 'prod'],
  },
})

const visible = computed(() => {
  if (typeof props.production === 'boolean') return !props.production

  return !props.production.includes(props.environment.toLowerCase())
})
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
