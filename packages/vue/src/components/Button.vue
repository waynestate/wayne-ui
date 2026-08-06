<script setup>
/**
 * Button, or a link that looks like one.
 *
 * `as="a"` renders an anchor, because "goes somewhere" and "does something"
 * are different controls no matter how they are painted: a link responds to
 * Enter and offers a context menu, a button responds to Space. Choosing the
 * element by prop keeps the semantics honest while the class list stays the
 * same.
 *
 * A disabled anchor uses `aria-disabled` and drops its href rather than the
 * `disabled` attribute, which anchors do not have. It stays focusable on
 * purpose: a control that vanishes from the tab order when it becomes
 * unavailable is one a keyboard user cannot find again to ask why.
 *
 * Icon-only buttons get their name from the `label` prop, rendered visually
 * hidden. `label` cannot be made a required prop without breaking every
 * published caller that already omits it on a plain, labeled button, so an
 * icon-only button with no label instead warns in development (Vue only runs
 * a prop validator outside a production build) rather than silently shipping
 * an unnamed control the way it used to. Blade's equivalent throws outright,
 * because a fresh Blade template has no such published callers to break.
 *
 * `loading` marks the control busy without disabling it, for the same reason
 * an anchor keeps its focusability while disabled: a request that is still in
 * flight is exactly when a control is most likely to already hold focus, and
 * the native `disabled` attribute would drop it from the tab order the moment
 * the flight starts. A caller that needs to refuse a second click while one is
 * pending guards its own handler; this only ever describes the state.
 */
import { computed } from 'vue'
import Icon from './Icon.vue'

const props = defineProps({
  /** `primary` | `accent` | `outline` | `ghost` | `danger` | `''` for the bare button. */
  variant: { type: String, default: 'primary' },
  /** `sm` | `lg` | `''`. */
  size: { type: String, default: '' },
  /** Square, icon-only. Requires `label`. */
  icon: { type: Boolean, default: false },
  /** Accessible name for icon-only buttons, or an override for any button. */
  label: {
    type: String,
    default: '',
    validator(value, props) {
      if (props.icon && !value) {
        console.warn(
          '[WayneUI] <Button icon> with no label renders an icon-only control with no accessible name. Pass a label.',
        )
      }
      return true
    },
  },
  as: { type: String, default: 'button' },
  href: { type: String, default: '' },
  type: { type: String, default: 'button' },
  disabled: { type: Boolean, default: false },
  /**
   * In-flight state. `aria-busy` tells assistive technology the control is
   * working; the label is kept so the button does not lose its name mid-action.
   */
  loading: { type: Boolean, default: false },
})

const isLink = computed(() => props.as === 'a')

const classes = computed(() => [
  'wsu-btn',
  props.variant ? `wsu-btn--${props.variant}` : '',
  props.size ? `wsu-btn--${props.size}` : '',
  props.icon ? 'wsu-btn--icon' : '',
])
</script>

<template>
  <component
    :is="as"
    :class="classes"
    :type="isLink ? undefined : type"
    :href="isLink && !disabled ? href : undefined"
    :role="isLink && disabled ? 'link' : undefined"
    :disabled="!isLink && disabled ? true : undefined"
    :aria-disabled="isLink && disabled ? 'true' : undefined"
    :aria-busy="loading ? 'true' : undefined"
  >
    <!-- The spinner replaces nothing: the label stays put so the accessible
         name is stable while the action runs. -->
    <Icon v-if="loading" name="loader-circle" />
    <slot>
      <span v-if="icon" class="wsu-sr-only">{{ label }}</span>
      <template v-else>{{ label }}</template>
    </slot>
    <span v-if="icon && $slots.default && label" class="wsu-sr-only">{{ label }}</span>
  </component>
</template>
