<script setup>
/**
 * A conversation, read in the order it happened.
 *
 * `<ol>` rather than a stack of divs, for the same reason the timeline is one:
 * the sequence is the information (1.3.2). `aria-live="polite"` marks it as a
 * region that grows; a transcript rendered once and never changed announces
 * nothing extra because a live region only speaks up about changes made
 * after it exists, but an application that pushes a new message onto `items`
 * gets it read out without moving focus. It sits on the list itself rather
 * than a wrapping `role="log"`, because a non-list role on the `<ol>` would
 * leave its `<li>` children with no list to belong to.
 *
 * Which side a bubble sits on is a visual convenience, not the only way to
 * tell who is speaking: the name is always real text in the header, whether
 * the message was sent or received (1.4.1).
 */
import Avatar from './Avatar.vue'

defineProps({
  /**
   * `[{ id, from, name, avatar, time, datetime, message, status }]`.
   * `from` is `'sent'` or `'received'`. `status`, when given, is a short line
   * under the bubble such as "Delivered" or "Seen".
   */
  items: { type: Array, default: () => [] },
  /** Names the log for screen reader users. */
  label: { type: String, default: 'Conversation' },
})
</script>

<template>
  <ol class="wsu-chat" aria-live="polite" :aria-label="label">
    <li
      v-for="item in items"
      :key="item.id"
      class="wsu-chat__message"
      :class="{ 'wsu-chat__message--sent': item.from === 'sent' }"
    >
      <span class="wsu-chat__avatar">
        <Avatar :name="item.name" :src="item.avatar" size="sm" />
      </span>
      <div class="wsu-chat__content">
        <div class="wsu-chat__header">
          <span class="wsu-chat__name">{{ item.name }}</span>
          <time class="wsu-chat__time" :datetime="item.datetime">{{ item.time }}</time>
        </div>
        <p class="wsu-chat__bubble">{{ item.message }}</p>
        <span v-if="item.status" class="wsu-chat__status">{{ item.status }}</span>
      </div>
    </li>
  </ol>
</template>
