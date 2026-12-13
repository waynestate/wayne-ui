<script setup>
/**
 * The section navigation column: docked above the medium breakpoint, an
 * overlay drawer below it.
 *
 * `hidden` is on the element in the markup, and the stylesheet re-shows it at
 * the docked breakpoint. That looks backwards until you consider the failure it
 * avoids: a drawer hidden by `transform: translateX(-100%)` still has its links
 * in the tab order, so a keyboard user tabs into an off-screen menu and loses
 * track of focus entirely (2.4.3). `display: none` is the only way to be sure
 * they are gone, and `hidden` is how the runtime toggles it.
 *
 * The backdrop is a sibling rather than a child so that a click on it is not a
 * click inside the drawer. The runtime marks everything else on the page
 * `inert` while the drawer is open, which is what keeps focus inside it, and
 * returns focus to the button that opened it on close.
 *
 * The `primary-nav` slot exists because AppBar's own `.wsu-app-bar__nav` is
 * hidden below the medium breakpoint with nothing standing in for it. This
 * drawer is the only other place on the page at that width, so it is where
 * those links have to live too, or they are simply gone for anyone below
 * 768px: not a smaller menu, no menu.
 */
import { onBeforeUnmount, useTemplateRef } from 'vue'
import { releaseDrawers } from '@waynestate/wayne-ui-css/theme'
import Icon from './Icon.vue'

/**
 * Close this drawer if it is open when it goes away.
 *
 * AppShell does the same for everything inside it; this covers a Sidebar
 * rendered conditionally, or outside a shell, so the inert state it put on the
 * rest of the page never outlives it.
 */
const nav = useTemplateRef('nav')
onBeforeUnmount(() => {
  if (nav.value) releaseDrawers(nav.value)
})

defineProps({
  /** Must match AppBar's `drawer` prop. */
  id: { type: String, default: 'app-sidebar' },
  /**
   * Names the landmark. "Sections" or "Filters" rather than "Navigation":
   * screen readers already announce the role, so "Navigation navigation" is
   * what "aria-label=Navigation" actually produces.
   */
  label: { type: String, default: 'Sections' },
  closeLabel: { type: String, default: 'Close navigation menu' },
  /**
   * Label for the `primary-nav` slot's own `<ul>`. There is no heading text to
   * point an `aria-labelledby` at, the way the groups below it have, because
   * this group is not new content: it is AppBar's own `nav` items, repeated
   * here for the one range of widths at which the bar's copy is hidden.
   */
  primaryNavLabel: { type: String, default: 'Primary' },
})
</script>

<template>
  <div class="wsu-drawer-backdrop" :data-wsu-drawer-backdrop="id" hidden />

  <nav ref="nav" class="wsu-sidebar" :id="id" :aria-label="label" hidden tabindex="-1">
    <div class="wsu-sidebar__inner">
      <!-- Hidden by the stylesheet where the sidebar is docked and there is
           nothing to close. -->
      <button
        class="wsu-btn wsu-btn--icon wsu-btn--ghost wsu-sidebar__close"
        type="button"
        data-wsu-drawer-close
      >
        <span class="wsu-sr-only">{{ closeLabel }}</span>
        <Icon name="x" />
      </button>

      <!--
        AppBar's own nav is `display: none` below the medium breakpoint, and
        the drawer becomes the only place left to reach it, so this repeats
        the same links. `chrome.css` hides this copy again once the sidebar
        docks, where AppBar's copy is back and two would say the same thing
        twice. Pass `<li>` elements, the same shape SidebarNav renders below.
      -->
      <div v-if="$slots['primary-nav']" class="wsu-sidebar__primary-nav">
        <ul class="wsu-sidebar__list" :aria-label="primaryNavLabel">
          <slot name="primary-nav" />
        </ul>
      </div>

      <slot />
    </div>
  </nav>
</template>
