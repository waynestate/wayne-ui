<script setup>
/**
 * Page title, subtitle and the actions belonging to the page as a whole.
 *
 * `level` is a prop rather than a fixed `<h1>` because a page can legitimately
 * carry more than one of these. A detail panel inside a page already headed by
 * an `<h1>` needs an `<h2>`, or the heading outline breaks. The outline is how
 * most screen reader users move around a page (2.4.10), so this is not a
 * cosmetic choice.
 *
 * The subtitle stays a `<p>`. It describes the title; promoting it to a heading
 * puts a rung in the outline that leads nowhere.
 */
import { PageHeader } from '@waynestate/wayne-ui-vue'

defineProps({
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  /** 1–6. Pick the one that keeps the document outline in order. */
  level: { type: Number, default: 1, validator: (n) => n >= 1 && n <= 6 },
})
</script>

<template>
  <PageHeader :title="title" :subtitle="subtitle" :level="level">
    <slot>{{ title }}</slot>

    <template v-if="$slots.subtitle" #subtitle>
      <slot name="subtitle" />
    </template>

    <template v-if="$slots.actions" #actions>
      <slot name="actions" />
    </template>
  </PageHeader>
</template>
