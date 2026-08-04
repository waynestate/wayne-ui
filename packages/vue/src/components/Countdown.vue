<script setup>
/**
 * A count to a fixed moment: a registration deadline, an application
 * closing.
 *
 * The ticking itself carries no script here. `data-wsu-countdown` and the
 * attributes beside it are read by the shared runtime in
 * `@waynestate/wayne-ui-css/theme`, the same module the static, raw-PHP and
 * Blade paths load directly, so the countdown behaves identically on all
 * four rather than reimplementing the same interval four times and risking
 * four different answers for what "one day left" rounds to. `useChromeRuntime`,
 * called once by `AppShell`, wires it up for markup Vue has only just mounted.
 *
 * The digits are cosmetic; the `<time>` beside the label is what a screen
 * reader user needs, labelled by that sentence and read on request rather
 * than announced on every tick, because a live region repeating itself every
 * second would drown out the rest of the page.
 *
 * The pause button is the WCAG 2.2.2 mechanism for a display that moves on
 * its own for more than five seconds with nothing essential about that
 * movement: it freezes the digits and the `<time>` text, never the target
 * moment itself, which keeps arriving on schedule whether the display is
 * paused or not.
 */
import { useId } from 'vue'
import Icon from './Icon.vue'

defineProps({
  /** ISO 8601 moment this counts down to. */
  target: { type: String, required: true },
  /** The sentence read beside the digits, e.g. "Registration closes in". */
  label: { type: String, default: 'Time remaining' },
  /** The noun used once the target has passed, e.g. "Registration". */
  subject: { type: String, default: 'Time' },
})

const labelId = `${useId()}-countdown-label`
</script>

<template>
  <div class="wsu-countdown" data-wsu-countdown :data-wsu-countdown-target="target" :data-wsu-countdown-label="subject">
    <p class="wsu-countdown__label" :id="labelId">{{ label }}</p>
    <time
      class="wsu-countdown__value"
      role="timer"
      aria-live="off"
      :aria-labelledby="labelId"
      data-wsu-countdown-time
      datetime="P0DT0H0M0S"
    >
      <span class="wsu-countdown__segment">
        <span class="wsu-countdown__number" data-wsu-countdown-days>00</span>
        <span class="wsu-countdown__unit">days</span>
      </span>
      <span class="wsu-countdown__segment">
        <span class="wsu-countdown__number" data-wsu-countdown-hours>00</span>
        <span class="wsu-countdown__unit">hours</span>
      </span>
      <span class="wsu-countdown__segment">
        <span class="wsu-countdown__number" data-wsu-countdown-minutes>00</span>
        <span class="wsu-countdown__unit">minutes</span>
      </span>
      <span class="wsu-countdown__segment">
        <span class="wsu-countdown__number" data-wsu-countdown-seconds>00</span>
        <span class="wsu-countdown__unit">seconds</span>
      </span>
    </time>
    <button type="button" class="wsu-btn wsu-btn--outline wsu-btn--sm wsu-countdown__pause" data-wsu-countdown-pause aria-pressed="false">
      <span class="wsu-countdown__pause-state" data-wsu-countdown-pause-state="running">
        <Icon name="pause" />
        Pause
      </span>
      <span class="wsu-countdown__pause-state" data-wsu-countdown-pause-state="paused" hidden>
        <Icon name="play" />
        Resume
      </span>
    </button>
    <p class="wsu-countdown__status wsu-sr-only" role="status" data-wsu-countdown-status />
  </div>
</template>
