<script setup>
/**
 * The notification region: mount one, near the end of the layout.
 *
 * It is a named landmark rather than an anonymous stack, so a screen reader
 * user who hears a notification can navigate back to it and read it again, and
 * so anyone who missed one can find the region at all.
 *
 * Hover and focus pause the auto-dismiss countdown. WCAG 2.2.1 asks that
 * anything which disappears on a timer can be paused or extended, and a message
 * that vanished while it was being read was never delivered. The toasts
 * themselves are `role="status"`/`role="alert"`, so each is announced once when
 * it arrives without the region needing to be a live region as well: nesting
 * live regions is a reliable way to get things read twice.
 *
 * Arrival is animated by the stylesheet's @starting-style rule on `.wsu-toast`;
 * only the departure needs Vue, because an element being removed from the DOM
 * has no exit state to transition into. The `wsu-toast-*` classes TransitionGroup
 * applies are defined in wayne-ui-css alongside the toast itself, so nothing is
 * styled here and the motion is the same wherever a toast list is rendered from.
 *
 * `data-wsu-toasts="component"` opts this out of the shared runtime's own
 * toast queue in `@waynestate/wayne-ui-css/theme`, the same mechanism
 * `Carousel.vue`'s `data-wsu-carousel="component"` and `Tabs.vue`'s
 * `data-wsu-tabs="component"` already use. This component keeps its own
 * queue, timer and pause/resume in `toasts.js` rather than the runtime's,
 * because a Vue application raises a toast imperatively from anywhere in its
 * own code through `pushToast()`, which the runtime has no call site for.
 * Binding both here would put two dismiss handlers and two timers on one
 * toast, the failure DataTable's `data-wsu-sort="component"` documents for
 * the same reason.
 */
import { useToasts } from '../composables/toasts.js'
import Toast from './Toast.vue'

defineProps({
  label: { type: String, default: 'Notifications' },
})

const { toasts, dismiss, pause, resume } = useToasts()
</script>

<template>
  <TransitionGroup
    tag="div"
    name="wsu-toast"
    class="wsu-toasts"
    data-wsu-toasts="component"
    role="region"
    :aria-label="label"
    @mouseenter="pause"
    @mouseleave="resume"
    @focusin="pause"
    @focusout="resume"
  >
    <Toast
      v-for="toast in toasts"
      :key="toast.id"
      :variant="toast.variant"
      :title="toast.title"
      :message="toast.message"
      @dismiss="dismiss(toast.id)"
    />
  </TransitionGroup>
</template>
