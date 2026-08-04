<script setup>
/**
 * A short list of facts, shown one at a time: an announcement strip rather
 * than a marketing carousel.
 *
 * The rotation itself carries no script here. `data-wsu-rotate` and the
 * attributes beside it are read by the shared runtime in
 * `@waynestate/wayne-ui-css/theme`, the same module the static, raw-PHP and
 * Blade paths load directly, so this is one implementation rather than four.
 * `useChromeRuntime`, called once by `AppShell`, wires it up for markup Vue
 * has only just mounted.
 *
 * Every item is real markup the whole time, always; only which one carries
 * `data-wsu-rotate-active`, and therefore which one components.css renders
 * at full opacity, ever changes. A screen reader user who reaches this
 * control gets the whole list, in document order, whatever happens to be
 * current at that moment, so nothing here depends on catching a phrase
 * before it rotates away.
 *
 * The pause button is the same WCAG 2.2.2 mechanism Countdown's carries, for
 * the same reason: this moves on its own, indefinitely, with nothing
 * essential riding on the rotation itself.
 *
 * `prefers-reduced-motion` is handled there too, not here: the shared runtime
 * is what starts the interval at all, so it is also the only place that can
 * decide not to. A reduced-motion reader gets whichever item is already
 * marked `data-wsu-rotate-active` above (the first one, since nothing here
 * ever marks a different one) and it stays put until the pause button, which
 * renders as "resume" from the start in that case, is pressed on purpose.
 */
import { useId } from 'vue'
import Icon from './Icon.vue'

defineProps({
  /** At least two, or the second item never rotates in. */
  items: { type: Array, default: () => [] },
  /** Names the list for screen reader users. */
  label: { type: String, default: 'Announcements' },
  /** Milliseconds between rotations. */
  interval: { type: Number, default: 5000 },
})

const labelId = `${useId()}-rotate-label`
</script>

<template>
  <div class="wsu-rotator" data-wsu-rotate :data-wsu-rotate-interval="interval">
    <p class="wsu-rotator__label" :id="labelId">{{ label }}</p>
    <ul class="wsu-rotator__list" :aria-labelledby="labelId">
      <li
        v-for="(item, index) in items"
        :key="item"
        class="wsu-rotator__item"
        :data-wsu-rotate-active="index === 0 ? '' : undefined"
      >
        {{ item }}
      </li>
    </ul>
    <button type="button" class="wsu-btn wsu-btn--icon wsu-btn--ghost wsu-rotator__pause" data-wsu-rotate-pause aria-pressed="false">
      <span class="wsu-rotator__pause-state" data-wsu-rotate-pause-state="running">
        <Icon name="pause" />
        <span class="wsu-sr-only">Pause {{ label.toLowerCase() }}</span>
      </span>
      <span class="wsu-rotator__pause-state" data-wsu-rotate-pause-state="paused" hidden>
        <Icon name="play" />
        <span class="wsu-sr-only">Resume {{ label.toLowerCase() }}</span>
      </span>
    </button>
  </div>
</template>
