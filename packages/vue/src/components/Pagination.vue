<script setup>
/**
 * Page navigation.
 *
 * A <nav> with a name, because a page can carry more than one set of these and
 * "Navigation, navigation" is not a useful thing to hear twice.
 *
 * The current page is marked with `aria-current="page"`, which is what the
 * stylesheet keys off, so the filled pill and the announced current page are
 * the same fact. The previous/next arrows are icons, so they carry their names
 * in `aria-label`; an arrow glyph is announced as nothing at all.
 *
 * The ellipsis between page ranges is `aria-hidden` and is not a link. It is a
 * typographic mark, not a destination.
 *
 * Previous and Next stay in the document at both ends of the range, marked
 * `aria-disabled` rather than removed. A control that vanishes the moment it
 * is activated leaves focus with nowhere to go but `<body>`, and the next Tab
 * lands past everything that follows it. Disabled or not, they keep a real
 * `href` (to the nearest valid page, or the current one) so an anchor stays
 * exactly what an anchor has to be to remain focusable: a link.
 *
 * A click is only ever intercepted, never doubled. With `href` set, a plain
 * left click is prevented and turned into a `change` event, the same as the
 * JavaScript pager; a modified click (a new tab, a different window, a
 * middle-click) is left alone so the real link still does that job. Without
 * both halves of that guard, a consumer that reacts to `change` by routing
 * client-side gets a second, competing navigation from the `<a>` underneath.
 */
import { computed } from 'vue'
import Icon from './Icon.vue'

const props = defineProps({
  current: { type: Number, default: 1 },
  total: { type: Number, default: 1 },
  label: { type: String, default: 'Pagination' },
  /**
   * Builds the href for a page. Omit it for a JavaScript-driven pager: the
   * items then render as <button>s and the component emits `change`. An <a>
   * without an href is not focusable and has no link role, so it is never the
   * fallback here (2.1.1, 4.1.2).
   */
  href: { type: Function, default: null },
  /** Page links either side of the current page before the list elides. */
  siblings: { type: Number, default: 1 },
})

const emit = defineEmits(['change'])

/** Page numbers plus `'…'` markers, e.g. [1, '…', 4, 5, 6, '…', 12]. */
const pages = computed(() => {
  const { current, total, siblings } = props
  const first = 1
  const last = Math.max(total, 1)
  const from = Math.max(first, current - siblings)
  const to = Math.min(last, current + siblings)

  const list = []
  if (from > first) {
    list.push(first)
    if (from > first + 1) list.push('…')
  }
  for (let page = from; page <= to; page += 1) list.push(page)
  if (to < last) {
    if (to < last - 1) list.push('…')
    list.push(last)
  }
  return list
})

const hrefFor = (page) => (props.href ? props.href(page) : undefined)
const itemAs = computed(() => (props.href ? 'a' : 'button'))

/** Keeps a boundary control's href on a real page when the target does not exist. */
const clampedPage = (page) => Math.min(Math.max(page, 1), Math.max(props.total, 1))

/** A new tab, a new window, or a middle-click: real link behaviour, left alone. */
function isModifiedClick(event) {
  return (
    event.defaultPrevented ||
    (event.button !== undefined && event.button !== 0) ||
    event.metaKey ||
    event.altKey ||
    event.ctrlKey ||
    event.shiftKey
  )
}

function go(page, event) {
  const inRange = page >= 1 && page <= props.total && page !== props.current
  if (!inRange) {
    // Still a link underneath; still has to not go anywhere.
    event.preventDefault()
    return
  }
  if (props.href && isModifiedClick(event)) return
  event.preventDefault()
  emit('change', page)
}
</script>

<template>
  <nav class="wsu-pagination" :aria-label="label">
    <ul class="wsu-pagination__list">
      <li>
        <component
          :is="itemAs"
          class="wsu-pagination__link"
          :type="itemAs === 'button' ? 'button' : undefined"
          :href="itemAs === 'a' ? hrefFor(clampedPage(current - 1)) : undefined"
          :aria-disabled="current <= 1 ? 'true' : undefined"
          aria-label="Previous page"
          @click="go(current - 1, $event)"
        >
          <Icon name="chevron-left" />
        </component>
      </li>

      <li v-for="(page, index) in pages" :key="`${page}-${index}`">
        <span v-if="page === '…'" class="wsu-pagination__link" aria-hidden="true">…</span>
        <component
          v-else
          :is="itemAs"
          class="wsu-pagination__link"
          :type="itemAs === 'button' ? 'button' : undefined"
          :href="hrefFor(page)"
          :aria-current="page === current ? 'page' : undefined"
          :aria-label="`Page ${page}`"
          @click="go(page, $event)"
        >
          {{ page }}
        </component>
      </li>

      <li>
        <component
          :is="itemAs"
          class="wsu-pagination__link"
          :type="itemAs === 'button' ? 'button' : undefined"
          :href="itemAs === 'a' ? hrefFor(clampedPage(current + 1)) : undefined"
          :aria-disabled="current >= total ? 'true' : undefined"
          aria-label="Next page"
          @click="go(current + 1, $event)"
        >
          <Icon name="chevron-right" />
        </component>
      </li>
    </ul>
  </nav>
</template>
