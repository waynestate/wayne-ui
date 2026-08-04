<script setup>
/**
 * A sequence of dated events, read as one history.
 *
 * `<ol>` because the order is the information (1.3.2): reordering these
 * entries changes what happened when. The marker dot is decorative and
 * `aria-hidden`, because the date and title beside it already say everything
 * it would otherwise stand in for.
 *
 * Not the same job as `Steps`: a timeline is a record of what already
 * happened, a step is a position in a process still under way. Sharing one
 * marker class between the two is exactly the trap finding 83 documents, so
 * each keeps its own.
 */
defineProps({
  /** `[{ time, datetime, title }]`. `datetime` is the machine-readable ISO value for `<time>`. */
  items: { type: Array, default: () => [] },
})
</script>

<template>
  <ol class="wsu-timeline">
    <li v-for="(item, index) in items" :key="item.datetime + index" class="wsu-timeline__item">
      <span class="wsu-timeline__marker" aria-hidden="true"></span>
      <time class="wsu-timeline__time" :datetime="item.datetime">{{ item.time }}</time>
      <p class="wsu-timeline__title">{{ item.title }}</p>
    </li>
  </ol>
</template>
