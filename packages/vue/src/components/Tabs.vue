<script setup>
/**
 * Tabs, following the ARIA Authoring Practices tab pattern.
 *
 * The keyboard contract is the whole component. A tab list is a single stop in
 * the tab order, one tab has `tabindex="0"` and the rest have `-1` (a roving
 * tabindex), and the arrow keys move between them. Leaving every tab
 * focusable means a keyboard user has to press Tab past all of them to reach
 * the panel, which is exactly the tedium the pattern exists to avoid.
 *
 *   Left/Right   previous/next tab, wrapping
 *   Home/End     first/last tab
 *
 * Activation is automatic: moving focus selects. That is the APG default and
 * the right choice when panels are already rendered, because it saves a
 * keystroke and matches what sighted mouse users see. `manual` switches to
 * select-on-Enter/Space, which is the correct behaviour when switching a panel
 * is expensive or destructive.
 *
 * Panels are labelled by their tab and vice versa, so a screen reader user who
 * arrives in a panel can find out which one it is.
 *
 * `data-wsu-tabs="component"` opts this out of the shared runtime's own tab
 * wiring in packages/css/src/theme.js. That runtime exists so the static,
 * raw-PHP and Blade paths get the same keyboard pattern with no framework;
 * binding it here too would put two handlers on one button, the same failure
 * DataTable's `data-wsu-sort="component"` already documents for the same
 * reason: Vue's re-render and a plain DOM listener would each think they own
 * `aria-selected` last, and the first press would select and immediately
 * revert.
 */
import { computed, nextTick, ref, useId, useTemplateRef, watch } from 'vue'

const props = defineProps({
  /** `[{ id, label }]`. */
  tabs: { type: Array, default: () => [] },
  /** Selected tab id. */
  modelValue: { type: String, default: '' },
  /** Names the tablist for screen reader users. */
  label: { type: String, default: 'Sections' },
  /** Focus moves without selecting; Enter or Space selects. */
  manual: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const uid = useId()
const tabRefs = useTemplateRef('tabRefs')

const selected = computed(() => props.modelValue || props.tabs[0]?.id || '')
/** Focus can lead selection in manual mode, so the two are tracked separately. */
const focused = ref(selected.value)

watch(selected, (value) => {
  focused.value = value
})

const tabId = (id) => `${uid}-tab-${id}`
const panelId = (id) => `${uid}-panel-${id}`

function select(id) {
  emit('update:modelValue', id)
}

async function focusTab(index) {
  const { id } = props.tabs[index]
  focused.value = id
  if (!props.manual) select(id)
  await nextTick()
  tabRefs.value?.[index]?.focus()
}

function onKeydown(event, index) {
  const last = props.tabs.length - 1
  const keys = {
    ArrowLeft: () => focusTab(index === 0 ? last : index - 1),
    ArrowRight: () => focusTab(index === last ? 0 : index + 1),
    Home: () => focusTab(0),
    End: () => focusTab(last),
  }

  if (keys[event.key]) {
    event.preventDefault()
    keys[event.key]()
    return
  }

  // Space would scroll the page; Enter is harmless but handled together so the
  // two behave the same way, which is what users expect of a tab.
  if (props.manual && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault()
    select(props.tabs[index].id)
  }
}
</script>

<template>
  <div class="wsu-tabs" data-wsu-tabs="component">
    <div class="wsu-tabs__list" role="tablist" :aria-label="label">
      <button
        v-for="(tab, index) in tabs"
        :key="tab.id"
        ref="tabRefs"
        class="wsu-tabs__tab"
        type="button"
        role="tab"
        :id="tabId(tab.id)"
        :aria-selected="String(tab.id === selected)"
        :aria-controls="panelId(tab.id)"
        :tabindex="tab.id === focused ? 0 : -1"
        @click="select(tab.id)"
        @keydown="onKeydown($event, index)"
      >
        {{ tab.label }}
      </button>
    </div>

    <!--
      `tabindex="0"` on the panel so a keyboard user can reach content that has
      no focusable child of its own, otherwise the panel is unreachable and
      unscrollable by keyboard.
    -->
    <div
      v-for="tab in tabs"
      :key="tab.id"
      class="wsu-tabs__panel"
      role="tabpanel"
      :id="panelId(tab.id)"
      :aria-labelledby="tabId(tab.id)"
      :hidden="tab.id !== selected || undefined"
      tabindex="0"
    >
      <slot :name="tab.id" :tab="tab" />
    </div>
  </div>
</template>
