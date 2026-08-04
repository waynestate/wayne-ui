<script setup>
/**
 * Page title, subtitle and the actions that belong to the page as a whole.
 *
 * `level` is a prop rather than a fixed <h1> because a page can legitimately
 * have more than one of these: a detail panel inside a page already headed by
 * an <h1> needs an <h2> or the heading outline breaks, and the outline is how
 * most screen reader users navigate a page (2.4.10).
 *
 * The subtitle is a <p>, not a lower-level heading. It is a description of the
 * title, and promoting it to a heading puts a rung in the outline that leads
 * nowhere.
 */
defineProps({
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  /** 1–6. Pick the one that keeps the document outline in order. */
  level: { type: Number, default: 1, validator: (n) => n >= 1 && n <= 6 },
})
</script>

<template>
  <div class="wsu-page-header">
    <div>
      <component :is="`h${level}`" class="wsu-page-header__title">
        <slot>{{ title }}</slot>
      </component>
      <p v-if="subtitle || $slots.subtitle" class="wsu-page-header__subtitle">
        <slot name="subtitle">{{ subtitle }}</slot>
      </p>
    </div>

    <div v-if="$slots.actions" class="wsu-page-header__actions">
      <slot name="actions" />
    </div>
  </div>
</template>
