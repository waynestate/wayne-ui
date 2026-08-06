<script setup>
/**
 * Application search, the field that searches *this* tool's records, as
 * distinct from the wayne.edu site search in the official masthead.
 *
 * A real <form role="search"> rather than a bare input, so it lands in the
 * search landmark, submits on Enter without a keydown handler, and works with
 * JavaScript unavailable when an `action` is given.
 *
 * Two shapes:
 *
 *   inline      an always-open field. The internal template's bar, where there
 *               is no other search box to be confused with.
 *   expandable  an icon that grows into a field when reached for. Used where
 *               the official masthead already carries a wayne.edu search box:
 *               two fields side by side, doing different jobs and looking
 *               identical, is a confusing thing to put in front of someone.
 *
 * The growth is animated by the stylesheet, not by this component: the width
 * transition is what tells you the icon and the field are one control, and it
 * has to look the same in the Blade and static-HTML output. Everything
 * behavioral (expanding, focusing the field, collapsing only when it is
 * empty, Cmd/Ctrl+K) is wayne-ui-css/theme's, wired off `data-wsu-search-expand`
 * and `data-wsu-search-hotkey`.
 *
 * WCAG 2.1.4 is why the shortcut carries a modifier: a bare character key fires
 * while a speech-input user is dictating.
 */
import { computed, useId } from 'vue'
import Icon from './Icon.vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  /** Accessible name for the field and for the expand trigger. */
  label: { type: String, default: 'Search this application' },
  placeholder: { type: String, default: 'Search' },
  /** Query parameter name. `q` matches the rest of the university's search endpoints. */
  name: { type: String, default: 'q' },
  /** Form target. Omit for a JS-only search; the component then emits `submit`. */
  action: { type: String, default: '' },
  method: { type: String, default: 'get' },
  /** Rest as an icon and grow into a field. */
  expandable: { type: Boolean, default: false },
  /** Advertise and enable Cmd/Ctrl+K. */
  hotkey: { type: Boolean, default: false },
  /**
   * Spoken description of the field. Defaults to the shortcut sentence when a
   * hotkey is enabled; set it where the field needs distinguishing from another
   * search box on the same page.
   */
  hint: { type: String, default: '' },
  id: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue', 'submit'])

const uid = useId()
const fieldId = computed(() => props.id || `${uid}-field`)
const hintId = computed(() => `${uid}-hint`)

const hintText = computed(() => {
  if (props.hint) return props.hint
  return props.hotkey ? 'Press Command or Control plus K to search' : ''
})

/**
 * The <kbd> glyph is decorative and only shown on the always-open field. It is
 * aria-hidden because "⌘K" is announced as loose letters or skipped altogether
 * depending on the screen reader: the sentence above carries it instead. On
 * the expandable field there is no room for it while collapsed.
 *
 * It is styled like the Kbd component without being one: this instance is
 * legitimately aria-hidden, and Kbd's own uses render real content that must
 * never be. See .wsu-app-bar__search-hint in chrome.css.
 */
const showGlyph = computed(() => props.hotkey && !props.expandable)

function onSubmit(event) {
  if (props.action) return // let the browser navigate
  event.preventDefault()
  emit('submit', props.modelValue)
}
</script>

<template>
  <!--
    <form> stays the first root node so a caller reading .element or .classes()
    off this component still gets the search landmark, the way it did before
    this had two roots.

    The inline field's label is a sibling AFTER the form, outside it, matching
    the static template and the Blade partial: nothing else names the field
    while collapsed, so the label has to be reachable on its own. The
    expandable variant nests it inside instead, after the trigger, because the
    trigger carries the accessible name while collapsed and the label only
    matters once the field exists.
  -->
  <form
    class="wsu-app-bar__search"
    :class="{ 'wsu-app-bar__search--expandable': expandable }"
    role="search"
    :action="action || undefined"
    :method="method"
    :data-wsu-search-expand="expandable ? '' : undefined"
    @submit="onSubmit"
  >
    <template v-if="expandable">
      <!-- The trigger is the control while collapsed, so it carries the name. -->
      <button class="wsu-app-bar__search-trigger" type="button">
        <span class="wsu-sr-only">{{ label }}</span>
        <Icon name="search" />
      </button>
      <label class="wsu-sr-only" :for="fieldId">{{ label }}</label>
    </template>
    <Icon v-else name="search" />

    <input
      :id="fieldId"
      class="wsu-app-bar__search-field"
      type="search"
      :name="name"
      :value="modelValue"
      :placeholder="placeholder"
      :aria-describedby="hintText ? hintId : undefined"
      :data-wsu-search-hotkey="hotkey ? '' : undefined"
      @input="emit('update:modelValue', $event.target.value)"
    />

    <span v-if="hintText" :id="hintId" class="wsu-sr-only">{{ hintText }}</span>
    <kbd v-if="showGlyph" class="wsu-app-bar__search-hint" aria-hidden="true">&#8984;K</kbd>
  </form>

  <label v-if="!expandable" class="wsu-sr-only" :for="fieldId">{{ label }}</label>
</template>
