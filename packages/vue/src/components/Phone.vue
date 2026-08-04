<script setup>
/**
 * A phone body around whatever the slot holds.
 *
 * The frame is not decoration the way Browser's toolbar or Window's dots
 * are: its shape is what tells a sighted reader the content inside is a
 * phone screen rather than a page, the same fact "on your phone" would carry
 * in a sentence. Hiding the whole thing with aria-hidden, the instinct that
 * is right for the other two frames, would remove that fact for anyone not
 * looking at it, so this carries role="group" and a label instead. The notch
 * has nothing of its own to say and is the one piece that stays aria-hidden.
 */
const props = defineProps({
  /** What a screen reader hears in place of the shape a sighted reader sees. */
  label: { type: String, default: 'Phone preview' },
  /**
   * `''` | `brand` | `accent` | `success` | `danger`. Recolours the case
   * (and the notch, which has to match it to still read as a cutout). The
   * bezel stays neutral hardware regardless: a real case's rim does not
   * usually match its shell either. A wallpaper needs no prop of its own; it
   * is already whatever the caller puts in the default slot.
   */
  variant: { type: String, default: '' },
})

const allowedVariants = ['brand', 'accent', 'success', 'danger']
const variantClass = () =>
  allowedVariants.includes(props.variant) ? `wsu-phone--${props.variant}` : ''
</script>

<template>
  <div :class="['wsu-phone', variantClass()]" role="group" :aria-label="label">
    <span class="wsu-phone__notch" aria-hidden="true"></span>
    <div class="wsu-phone__screen">
      <slot />
    </div>
  </div>
</template>
