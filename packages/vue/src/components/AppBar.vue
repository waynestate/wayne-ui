<script setup>
/**
 * The application bar.
 *
 * Two shapes, differing only in how much university identity the page has
 * already established above them:
 *
 *   compact   internal tools. The shield stands in for the whole masthead, so
 *             the bar carries the brand and the tool's own navigation in ~50px
 *             instead of the ~140px a stacked masthead would spend.
 *   default   the bar sitting beneath a masthead, WayneUI's own, or the
 *             official wayne.edu header, which is already carrying the
 *             university's identity and its site search.
 *
 * Search follows from that. `searchVariant: 'inline'` is the always-open field
 * of the internal template, with a collapsed row beneath the bar at narrow
 * widths; `'expandable'` rests as an icon and grows, which is what you want
 * under a masthead that already has a wayne.edu search box.
 *
 * Behavior (the drawer toggle, the expanding field, the collapsed search row,
 * the theme button and the Cmd/Ctrl+K shortcut) is wired by wayne-ui-css/theme
 * off data attributes, not by listeners in this file. The markup is therefore
 * identical to the Blade and static-HTML output, and the behavior cannot drift
 * between them.
 */
import { computed, useId } from 'vue'
import Icon from './Icon.vue'
import AppSearch from './AppSearch.vue'
import { useTheme } from '../composables/theme.js'

const props = defineProps({
  /** `compact` | `default`. */
  variant: {
    type: String,
    default: 'compact',
    validator: (v) => ['compact', 'default'].includes(v),
  },
  /** The application's name. This is the tool's identity, not the university's. */
  title: { type: String, default: '' },
  titleHref: { type: String, default: '/' },

  /** University mark. Only the compact bar shows one: elsewhere a masthead has. */
  mark: { type: String, default: '' },
  markHref: { type: String, default: 'https://wayne.edu/' },
  markAlt: { type: String, default: 'Wayne State University' },

  /**
   * `[{ label, href, current, icon }]`.
   *
   * `icon` is optional and names a sprite symbol. It is decorative in every
   * case: the label sits beside it and says the same thing, so the icon is
   * hidden from assistive technology rather than being given a second name that
   * would be read out twice. An item with no icon still renders, so a bar can
   * mix the two without the labels falling out of line.
   */
  nav: { type: Array, default: () => [] },
  navLabel: { type: String, default: 'Primary' },
  /**
   * e.g. Inertia's `Link` or RouterLink. Receives `href` as `href`, the same
   * shape `Sidebar`'s own nav (`SidebarNav.vue`) and `Breadcrumbs.vue` already
   * take, so the bar's primary nav gets client-side navigation the same way
   * they do rather than a full page load on the links most likely to be
   * clicked first. Default renders a plain `<a>`, byte-identical to before
   * this prop existed: the markup contract fixes what the default nav item
   * renders, and only the default `nav` slot below is affected, a caller
   * supplying their own `nav` slot already controls the element it renders.
   */
  linkAs: { type: [String, Object, Function], default: 'a' },

  /** id of the Sidebar this bar's menu button opens. Empty hides the button. */
  drawer: { type: String, default: 'app-sidebar' },

  search: { type: Boolean, default: false },
  /** `inline` | `expandable`. */
  searchVariant: {
    type: String,
    default: 'inline',
    validator: (v) => ['inline', 'expandable'].includes(v),
  },
  searchQuery: { type: String, default: '' },
  searchLabel: { type: String, default: 'Search this application' },
  searchPlaceholder: { type: String, default: 'Search' },
  searchAction: { type: String, default: '' },
  /** Spoken description: use it where a second search box needs distinguishing. */
  searchHint: { type: String, default: '' },

  themeToggle: { type: Boolean, default: true },
  /** Signed-in user, shown as a static identity rather than a menu. */
  user: { type: String, default: '' },
})

const emit = defineEmits(['update:searchQuery', 'search'])

const uid = useId()
const searchRowId = `${uid}-search-row`

const isExpandable = computed(() => props.searchVariant === 'expandable')

/**
 * The theme button is labeled here as well as by the runtime.
 *
 * wayne-ui-css/theme sets aria-label and aria-pressed on every
 * [data-wsu-theme-toggle], but only once it has run. Rendering the same values
 * up front means the control is never briefly an unlabeled icon button,
 * which matters for a server-rendered page and for anyone whose screen reader
 * reaches the bar before the module has executed.
 */
const { isDark } = useTheme()
const themeLabel = computed(() =>
  isDark.value ? 'Switch to light theme' : 'Switch to dark theme',
)
</script>

<template>
  <header class="wsu-app-bar" :class="{ 'wsu-app-bar--compact': variant === 'compact' }">
    <div class="wsu-app-bar__inner">
      <!--
        Only rendered when there is a drawer to open. `--toggle--nav` is hidden
        above the medium breakpoint, where the sidebar is docked and there is
        nothing to toggle. aria-expanded/aria-controls are set by the runtime.
      -->
      <button
        v-if="drawer"
        class="wsu-btn wsu-btn--icon wsu-app-bar__toggle wsu-app-bar__toggle--nav"
        type="button"
        :data-wsu-drawer-toggle="drawer"
      >
        <span class="wsu-sr-only">Open navigation menu</span>
        <Icon name="menu" />
      </button>

      <template v-if="mark">
        <a class="wsu-app-bar__mark" :href="markHref">
          <img :src="mark" :alt="markAlt" />
        </a>
        <!-- Decorative rule: the bar reads as two things joined, not one title. -->
        <span class="wsu-app-bar__divider" aria-hidden="true" />
      </template>

      <slot name="brand">
        <a v-if="title" class="wsu-app-bar__brand" :href="titleHref">{{ title }}</a>
      </slot>

      <nav v-if="nav.length || $slots.nav" class="wsu-app-bar__nav" :aria-label="navLabel">
        <slot name="nav">
          <!--
            aria-current drives the styling as well as the semantics, so the
            highlighted item and the announced item cannot disagree.
            wsu-app-bar__item-icon sizes the glyph to its label; Blade and
            wsu_app_bar() add the same class, and scripts/extract-contract.mjs
            fails if any of the three stops.
          -->
          <component
            :is="linkAs"
            v-for="item in nav"
            :key="item.href + item.label"
            class="wsu-app-bar__item"
            :href="item.href"
            :aria-current="item.current ? 'page' : undefined"
          ><Icon v-if="item.icon" :name="item.icon" class="wsu-app-bar__item-icon" />{{ item.label }}</component>
        </slot>
      </nav>

      <!--
        The trailing controls, grouped rather than left as loose siblings of a
        spacer. A spacer only pushes whatever shares its own line, so once the
        bar wrapped, some of these could land on the spacer's line and the
        rest would wrap away from it with nothing pushing them. Grouped, this
        cluster wraps or does not as one thing, always flush with the trailing
        edge; see the comment on .wsu-app-bar__end in chrome.css.
      -->
      <div class="wsu-app-bar__end">
        <!--
          The inline field is hidden by CSS below the medium breakpoint, where
          the toggle and the row below take over. The expandable one is shown
          at every width, because it costs nothing while collapsed.
        -->
        <AppSearch
          v-if="search"
          :model-value="searchQuery"
          :label="searchLabel"
          :placeholder="searchPlaceholder"
          :action="searchAction"
          :hint="searchHint"
          :expandable="isExpandable"
          hotkey
          @update:model-value="emit('update:searchQuery', $event)"
          @submit="emit('search', $event)"
        />

        <button
          v-if="search && !isExpandable"
          class="wsu-btn wsu-btn--icon wsu-app-bar__toggle wsu-app-bar__search-toggle"
          type="button"
          :data-wsu-search-toggle="searchRowId"
        >
          <span class="wsu-sr-only">{{ searchLabel }}</span>
          <Icon name="search" />
        </button>

        <slot name="actions" />

        <button
          v-if="themeToggle"
          class="wsu-btn wsu-btn--icon wsu-app-bar__toggle"
          type="button"
          data-wsu-theme-toggle
          :aria-pressed="String(isDark)"
          :aria-label="themeLabel"
        >
          <!--
            Both glyphs are rendered and one is hidden, which is what the
            runtime then keeps in sync. Vue sets `hidden` on an <svg> with
            setAttribute rather than as a property, which matters, because
            `hidden` is defined on HTMLElement, and assigning it to an
            SVGElement creates an expando that reflects nothing. That once
            shipped a theme toggle whose icon and accessible name disagreed.
          -->
          <Icon name="moon" data-wsu-theme-icon="light" :hidden="isDark || undefined" />
          <Icon name="sun" data-wsu-theme-icon="dark" :hidden="!isDark || undefined" />
        </button>

        <slot name="user">
          <span v-if="user" class="wsu-app-bar__user">
            <Icon name="user" />
            <span>{{ user }}</span>
          </span>
        </slot>
      </div>
    </div>

    <!--
      Narrow-viewport search. `hidden` rather than shifted off-screen, so the
      field is genuinely absent from the tab order while collapsed (2.4.3).
    -->
    <div v-if="search && !isExpandable" :id="searchRowId" class="wsu-app-bar__search-row" hidden>
      <AppSearch
        :model-value="searchQuery"
        :label="searchLabel"
        :placeholder="searchPlaceholder"
        :action="searchAction"
        @update:model-value="emit('update:searchQuery', $event)"
        @submit="emit('search', $event)"
      />
    </div>
  </header>
</template>
