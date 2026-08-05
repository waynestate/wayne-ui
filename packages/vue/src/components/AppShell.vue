<script setup>
/**
 * The page frame: masthead / bar, body, footer.
 *
 * A four-row grid with the body taking the remaining space, so a short page's
 * footer sits at the bottom of the viewport without absolute positioning, and a
 * long page's footer follows the content. Nothing depends on a magic offset:
 * WayneUI 1.x compensated for its fixed navbar with `body { margin-top: 50px }`
 * and a sidebar at `top: 51px`, numbers that drift the moment anything wraps
 * and break outright at large text sizes.
 *
 * <main> carries `tabindex="-1"` so the skip link actually moves focus there
 * rather than only scrolling to it.
 */
import { computed, useSlots, useTemplateRef } from 'vue'
import { useChromeRuntime } from '../composables/theme.js'

const props = defineProps({
  /**
   * Two-column layout. Inferred from the `sidebar` slot, so the common case
   * needs no prop; set it explicitly when the sidebar is rendered conditionally
   * and the slot is present but empty.
   */
  sidebar: { type: Boolean, default: null },
  /** Centered single-purpose page (sign-in, an error, a confirmation). */
  centered: { type: Boolean, default: false },
  /** Wraps the content in `.wsu-shell__panel`; only meaningful when centered. */
  panel: { type: Boolean, default: false },
  /** Must match the SkipLink target. */
  mainId: { type: String, default: 'main' },
})

const slots = useSlots()
const root = useTemplateRef('root')

const hasSidebar = computed(() => (props.sidebar === null ? !!slots.sidebar : props.sidebar))

// The drawer, theme toggles and search shortcuts are wired by the shared
// runtime rather than by Vue listeners: see useChromeRuntime for why the
// timing is conditional.
useChromeRuntime(root)
</script>

<template>
  <div
    ref="root"
    class="wsu-shell"
    :class="{ 'wsu-shell--sidebar': hasSidebar, 'wsu-shell--centered': centered }"
  >
    <slot name="ribbon" />
    <slot name="masthead" />
    <slot name="bar" />

    <div class="wsu-shell__body">
      <slot name="sidebar" />

      <main :id="mainId" class="wsu-shell__main" tabindex="-1">
        <div v-if="panel" class="wsu-shell__panel">
          <slot />
        </div>
        <slot v-else />
      </main>
    </div>

    <slot name="footer" />
  </div>
</template>
