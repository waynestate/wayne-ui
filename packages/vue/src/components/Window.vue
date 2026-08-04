<script setup>
/**
 * A generic window frame around whatever the slot holds.
 *
 * The dots are decoration the same way Browser's are and carry aria-hidden
 * for the same reason. The title is not: unlike a browser's address bar, a
 * window's title can genuinely say what is inside, a filename, a session
 * name, so it renders as real text and stays in reading order rather than
 * being hidden with the dots beside it.
 */
const props = defineProps({
  /** What the window is showing, e.g. "schedule.ics". Omit for a bare bar. */
  title: { type: String, default: '' },
  /**
   * Swaps the frame's own edge for the accent border colour, a single
   * colour rather than the fixed set below: an edge reads as "this frame is
   * branded", not "this frame is red", so one accent says that.
   */
  bordered: { type: Boolean, default: false },
  /**
   * `''` | `brand` | `accent` | `success` | `danger`. Recolours the toolbar
   * strip only, its fill, its dots and its title text: never the content
   * slot, which is a caller's own markup this component cannot see the
   * foreground colour of.
   */
  variant: { type: String, default: '' },
})

const allowedVariants = ['brand', 'accent', 'success', 'danger']
const variantClass = () =>
  allowedVariants.includes(props.variant) ? `wsu-window--${props.variant}` : ''
</script>

<template>
  <div :class="['wsu-window', variantClass(), { 'wsu-window--bordered': bordered }]">
    <div class="wsu-window__bar">
      <span class="wsu-window__dots" aria-hidden="true"></span>
      <span v-if="title" class="wsu-window__title">{{ title }}</span>
    </div>
    <div class="wsu-window__content">
      <slot />
    </div>
  </div>
</template>
