<script setup>
/**
 * The application bar, as the internal WayneUI template configures it.
 *
 * This is a seam, not a component. The bar itself lives in
 * @waynestate/wayne-ui-vue and is not copied here. Copying it would fork
 * the markup contract, and the whole point of the contract is that the Vue,
 * Blade, raw-PHP and static-HTML paths emit the same class names. What is
 * copied is the *configuration*: which shape the bar takes, where the shield
 * lives, and what your application calls itself. Those are yours to edit.
 *
 * The defaults are the internal template's decisions:
 *
 *   compact             one bar, shield only. An internal tool is not a
 *                       marketing surface, and a stacked masthead spends ~140px
 *                       before the user reaches anything they came for.
 *   inline search       there is no wayne.edu search box on the page to be
 *                       confused with, so the field is always open. Under a
 *                       masthead, pass search-variant="expandable" instead.
 *
 * Anything not declared here falls through to AppBar, so `:user`, `@search`,
 * `theme-toggle` and the `actions` slot all still work.
 */
import { AppBar } from '@waynestate/wayne-ui-vue'

defineProps({
  /** The tool's name. This is the application's identity, not the university's. */
  title: { type: String, default: 'Wayne State application' },
  /**
   * `[{ label, href, current }]`. `current` drives `aria-current="page"`, which
   * is what the stylesheet keys off, so the highlighted item and the announced
   * item cannot drift apart.
   */
  nav: { type: Array, default: () => [] },
  /**
   * The university shield. `php artisan wayne-ui:install` and the docs both put
   * the marks here; point it wherever your build publishes them.
   */
  mark: { type: String, default: '/assets/wayne-ui/marks/wsu-shield.svg' },
  /** id of the sidebar the menu button opens. Must match WsuSidebar's `id`. */
  drawer: { type: String, default: 'app-sidebar' },
  /** Signed-in user: an identity, not a menu. */
  user: { type: String, default: '' },
})
</script>

<template>
  <AppBar
    variant="compact"
    :title="title"
    :mark="mark"
    :nav="nav"
    :drawer="drawer"
    :user="user"
    search
    search-variant="inline"
    v-bind="$attrs"
  >
    <template v-for="(_, slot) in $slots" #[slot]="scope">
      <slot :name="slot" v-bind="scope ?? {}" />
    </template>
  </AppBar>
</template>
