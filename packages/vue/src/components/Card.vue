<script setup>
/**
 * A bounded block of related content.
 *
 * `titleLevel` is a prop for the same reason PageHeader's is: a grid of cards
 * on a page headed by an <h1> needs <h2>s, and a card nested inside a section
 * needs <h3>s. Hardcoding one would make the heading outline wrong on most
 * pages that use more than one card.
 *
 * The card itself is never the clickable thing. A whole-card link swallows the
 * text selection, gives one enormous target with no name of its own, and hides
 * any other control inside it: the link goes in the footer or on the title.
 */
defineProps({
  title: { type: String, default: '' },
  /** 2–6. Pick the one that keeps the document outline in order. */
  titleLevel: { type: Number, default: 2, validator: (n) => n >= 1 && n <= 6 },
})
</script>

<template>
  <div class="wsu-card">
    <component v-if="title || $slots.title" :is="`h${titleLevel}`" class="wsu-card__title">
      <slot name="title">{{ title }}</slot>
    </component>

    <slot />

    <div v-if="$slots.footer" class="wsu-card__footer">
      <slot name="footer" />
    </div>
  </div>
</template>
