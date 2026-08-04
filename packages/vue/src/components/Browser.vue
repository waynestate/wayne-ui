<script setup>
/**
 * A browser window around whatever the slot holds: a page, a screenshot, a
 * live embed.
 *
 * The whole toolbar is aria-hidden. Real toolbar chrome names something, a
 * site, a security state; this one only draws the shape of one, and the text
 * in the address bar is illustration rather than a place anybody is going.
 * Hiding it costs nothing, because the slot content is what a reader came
 * for and it is never touched by this.
 */
const props = defineProps({
  /** Decorative address bar text, e.g. "reg.wayne.edu/schedule". Omit for a bare bar. */
  url: { type: String, default: '' },
  /**
   * Swaps the frame's own edge for the accent border colour, a single
   * colour rather than the fixed set below: an edge reads as "this frame is
   * branded", not "this frame is red", so one accent says that.
   */
  bordered: { type: Boolean, default: false },
  /**
   * `''` | `brand` | `accent` | `success` | `danger`. Recolours the toolbar
   * strip only, its fill, its dots: never the content slot, which is a
   * caller's own markup this component cannot see the foreground colour of.
   */
  variant: { type: String, default: '' },
})

const allowedVariants = ['brand', 'accent', 'success', 'danger']
const variantClass = () =>
  allowedVariants.includes(props.variant) ? `wsu-browser--${props.variant}` : ''
</script>

<template>
  <div :class="['wsu-browser', variantClass(), { 'wsu-browser--bordered': bordered }]">
    <div class="wsu-browser__bar" aria-hidden="true">
      <span class="wsu-browser__dots"></span>
      <span v-if="url" class="wsu-browser__url">{{ url }}</span>
    </div>
    <div class="wsu-browser__content">
      <slot />
    </div>
  </div>
</template>
