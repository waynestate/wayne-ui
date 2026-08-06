<script setup>
/**
 * WayneUI's own university masthead.
 *
 * Green in both themes, because it is the university's signature rather than
 * the application's furniture.
 *
 * This is the lightweight alternative to the official chrome. Use
 * `OfficialHeader` when the site is publicly accessible and must carry the real
 * wayne.edu masthead; use this when you want the university bar in a WayneUI
 * layout that stays on the design system's own tokens and type.
 *
 * Renders a <div>, not a <header>. AppBar is the page's banner landmark, and
 * two banners on one page is a landmark violation as well as a confusing thing
 * to navigate by.
 *
 * That div still needs to be reachable, though: a wordmark link and a couple
 * of utility links sitting in a div with no role are outside every landmark, so
 * someone moving by landmark never meets them. `role="region"` with a label is
 * the ARIA landmark built for exactly this: a section worth naming and jumping
 * to that is not the page's navigation, banner, search or main. Calling it
 * `nav` instead would overclaim, since a wordmark linking home is not itself a
 * navigation menu, and the search field already carries its own `search`
 * landmark, nested inside without conflict. "University" is a different name
 * from AppBar's own "Primary" nav, so the two stay distinguishable when both
 * are on the same page.
 */
import { useId } from 'vue'
import Icon from './Icon.vue'

defineProps({
  /** Wordmark image URL. Falls back to the `wordmark` slot. */
  wordmark: { type: String, default: '' },
  wordmarkAlt: { type: String, default: 'Wayne State University' },
  href: { type: String, default: 'https://wayne.edu/' },
  /** Utility links: `[{ label, href }]`. */
  links: { type: Array, default: () => [] },
  /** Show the wayne.edu site search. This searches the university, not the app. */
  search: { type: Boolean, default: false },
  searchAction: { type: String, default: 'https://wayne.edu/search' },
  searchLabel: { type: String, default: 'Search wayne.edu' },
})

const uid = useId()
</script>

<template>
  <div class="wsu-masthead" role="region" aria-label="University">
    <div class="wsu-masthead__inner">
      <a class="wsu-masthead__wordmark" :href="href">
        <slot name="wordmark">
          <img v-if="wordmark" :src="wordmark" :alt="wordmarkAlt" />
          <span v-else>{{ wordmarkAlt }}</span>
        </slot>
      </a>

      <div class="wsu-masthead__utility">
        <slot name="utility">
          <a
            v-for="link in links"
            :key="link.href + link.label"
            class="wsu-masthead__link"
            :href="link.href"
          >{{ link.label }}</a>
        </slot>

        <!--
          Field and submit are one seated control: the wrapper owns the border,
          the background and the focus ring, and draws the ring on :focus-within
          because that is the control the user perceives.
        -->
        <form v-if="search" class="wsu-masthead__search" role="search" :action="searchAction" method="get">
          <label class="wsu-sr-only" :for="`${uid}-q`">{{ searchLabel }}</label>
          <input
            :id="`${uid}-q`"
            class="wsu-masthead__search-field"
            type="search"
            name="q"
            placeholder="Search"
          />
          <!--
            `--ghost`, not `--icon`: three implementations of this button
            (here, masthead.blade.php, and the standalone wsu_masthead())
            rendered two treatments, and the two that agreed were the server
            paths, so Vue was the outlier. The contract can't see this
            divergence because the canonical native masthead example carries
            no search, so the reason is recorded here instead: keep this on
            `--ghost` to match the other two.
          -->
          <button class="wsu-btn wsu-btn--ghost" type="submit">
            <span class="wsu-sr-only">{{ searchLabel }}</span>
            <Icon name="search" />
          </button>
        </form>
      </div>
    </div>
  </div>
</template>
