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
 *
 * WHY THE CARD ITSELF CARRIES NO aria-labelledby: a <div> has no implicit
 * role, and ARIA ignores a labeling attribute on an element with a generic
 * role, so it would sit in the markup and name nothing. Confirmed against a
 * real accessibility tree: a bare <div aria-labelledby> produces no region and
 * no name at all, only `role="region" aria-labelledby` does. Giving every card
 * `role="region"` instead would name it, but at the cost of a landmark per
 * card, noise on a page with a dozen of them. `apps/examples/static-html`
 * gives the id to the heading and points a real landmark already inside the
 * card, its <form>, at that id instead. The title's id below exists so the
 * same pattern is reachable here: label whatever real landmark sits inside
 * the card, at this id, rather than the wrapper.
 */
import { computed, useId, useSlots } from 'vue'

const props = defineProps({
  title: { type: String, default: '' },
  /** 2–6. Pick the one that keeps the document outline in order. */
  titleLevel: { type: Number, default: 2, validator: (n) => n >= 1 && n <= 6 },
  /** Overrides the generated heading id a landmark inside the card can point at. */
  titleId: { type: String, default: '' },
})

const slots = useSlots()
const uid = useId()
const titleId = computed(() => {
  if (!(props.title || slots.title)) return undefined
  return props.titleId || `${uid}-card-title`
})
</script>

<template>
  <div class="wsu-card">
    <component v-if="title || $slots.title" :is="`h${titleLevel}`" :id="titleId" class="wsu-card__title">
      <slot name="title">{{ title }}</slot>
    </component>

    <slot />

    <div v-if="$slots.footer" class="wsu-card__footer">
      <slot name="footer" />
    </div>
  </div>
</template>
