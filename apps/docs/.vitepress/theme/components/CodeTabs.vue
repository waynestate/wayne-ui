<script setup>
/**
 * The same component in HTML, Blade and Vue.
 *
 * A real tablist: roving tabindex, Left and Right to move, Home and End to
 * jump, and the panels wired with aria-controls and aria-labelledby. A row of
 * divs with click handlers looks the same and is unusable without a mouse.
 *
 * Panels are hidden with the `hidden` attribute rather than opacity or a
 * zero height, so the code inside an inactive panel is genuinely out of the
 * tab order and out of the accessibility tree.
 */
import { computed, ref, useId } from 'vue'

const props = defineProps({
  /** `{ html, blade, vue }`, values are already highlighted HTML. */
  panels: { type: Object, required: true },
  /** Distinguishes this tablist from the others on the page. */
  label: { type: String, default: 'Code' },
})

const LABELS = { html: 'HTML', blade: 'Blade', vue: 'Vue' }

const order = computed(() => ['html', 'blade', 'vue'].filter((key) => props.panels[key]))

const uid = useId()
const selected = ref(order.value[0])
const buttons = ref([])

const tabId = (key) => `${uid}-tab-${key}`
const panelId = (key) => `${uid}-panel-${key}`

function focusTab(index) {
  const keys = order.value
  const next = (index + keys.length) % keys.length
  selected.value = keys[next]
  buttons.value[next]?.focus()
}

function onKeydown(event, index) {
  const handlers = {
    ArrowRight: () => focusTab(index + 1),
    ArrowLeft: () => focusTab(index - 1),
    Home: () => focusTab(0),
    End: () => focusTab(order.value.length - 1),
  }
  const handler = handlers[event.key]
  if (!handler) return
  event.preventDefault()
  handler()
}
</script>

<template>
  <div class="wsu-tabs-block">
    <div class="wsu-tabs-block__list" role="tablist" :aria-label="label">
      <button
        v-for="(key, index) in order"
        :key="key"
        ref="buttons"
        type="button"
        role="tab"
        class="wsu-tabs-block__tab"
        :id="tabId(key)"
        :aria-selected="key === selected"
        :aria-controls="panelId(key)"
        :tabindex="key === selected ? 0 : -1"
        @click="selected = key"
        @keydown="onKeydown($event, index)"
      >
        {{ LABELS[key] ?? key }}
      </button>
    </div>

    <div
      v-for="key in order"
      :key="key"
      role="tabpanel"
      class="wsu-tabs-block__panel"
      :id="panelId(key)"
      :aria-labelledby="tabId(key)"
      :hidden="key !== selected || undefined"
      tabindex="0"
      v-html="panels[key]"
    />
  </div>
</template>

<style scoped>
.wsu-tabs-block {
  margin: 20px 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  overflow: hidden;
}

.wsu-tabs-block__list {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  padding: 4px 4px 0;
  background: var(--vp-c-bg-soft);
  border-bottom: 1px solid var(--vp-c-divider);
}

.wsu-tabs-block__tab {
  min-height: 36px;
  padding: 6px 14px;
  border: 0;
  border-bottom: 3px solid transparent;
  background: none;
  color: var(--vp-c-text-2);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}

.wsu-tabs-block__tab:hover {
  color: var(--vp-c-text-1);
}

/* Weight and an underline as well as colour, so the selected tab is legible
   without colour vision. */
.wsu-tabs-block__tab[aria-selected='true'] {
  color: var(--vp-c-text-1);
  font-weight: 700;
  border-bottom-color: var(--vp-c-brand-1);
}

.wsu-tabs-block__panel {
  margin: 0;
}

/* Shiki emits a <pre class="shiki">; the surrounding box already has a border
   and a radius, so the block loses its own. */
.wsu-tabs-block__panel :deep(pre) {
  margin: 0;
  padding: 16px 20px;
  border-radius: 0;
  overflow-x: auto;
  font-size: 13px;
  line-height: 1.6;
  tab-size: 2;
}
</style>
