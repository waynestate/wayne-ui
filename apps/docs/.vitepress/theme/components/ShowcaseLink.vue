<script setup>
/**
 * The way back to the showcase site.
 *
 * Every showcase page links to Docs (see apps/site/src/lib/site.mjs). Nothing
 * here used to link the other way, so a reader who followed that link, or
 * landed on a docs page straight from a search engine, needed the address
 * bar to leave again.
 *
 * This is a plain anchor rather than an entry in `themeConfig.nav`, because
 * every nav link is rewritten by VitePress's own `normalizeLink`, which
 * prepends this site's `base` to any address that is not external. `base` is
 * `/docs/`, so the one destination that has to land outside `/docs/` is the
 * one link that mechanism cannot produce: asking for `/`, the showcase root,
 * comes back as `/docs/`, this page again.
 *
 * The href is computed from the running page's own URL rather than written
 * down as a guess, because the two things already on record here disagree
 * about what precedes it: the sitemap's hostname puts this deployment at
 * `/wayne-ui/docs/`, and the showcase's own Docs link assumes a flat `/docs`
 * with nothing in front of it. Both agree on the shape, a docs build nested
 * one level inside the site it documents, and finding where `/docs` starts
 * in the address bar answers the question without deciding which guess was
 * right.
 *
 * This is why the fix for "no obvious way back" is this link's own
 * visibility rather than `themeConfig.logoLink`. Unlike a `nav` entry,
 * `logoLink` is not passed through VitePress's `normalizeLink`, so it can
 * carry a raw `/` and would reach the showcase's root. It would also be
 * wrong the moment this site is not the flat deployment, because it is
 * written once at build time and cannot ask the address bar what it is
 * running under the way the computed href above does. Losing the logo as
 * the way back to the docs landing page for a guess that breaks on the one
 * deployment shape this file already accounts for was not worth it, so the
 * logo still opens `/docs/` and this link, made harder to miss below, is
 * still the one that leaves it.
 */
import { computed } from 'vue'

defineProps({
  /** 'bar' renders inline in the desktop nav row; 'screen' matches the
   *  mobile menu's own link style and closes that menu on click. */
  variant: { type: String, required: true },
})

const DOCS_BASE = '/docs/'

const href = computed(() => {
  // No address bar during the static build. The link corrects itself the
  // moment a real browser hydrates the page, before anyone can click it.
  if (typeof location === 'undefined') return DOCS_BASE

  // Dev runs the two sites as separate servers on their own ports, pinned in
  // apps/docs/.vitepress/config.mjs and apps/site/vite.config.js, with
  // nothing joining them the way the built site does.
  if (import.meta.env.DEV) return 'http://localhost:4180/'

  const path = location.pathname
  const at = path.indexOf(DOCS_BASE)
  return at === -1 ? '/' : path.slice(0, at + 1)
})

/**
 * Lucide's `house`, inlined rather than pulled from the sprite.
 *
 * The sprite this icon comes from is `packages/css`'s, built for a page that
 * links `wayne-ui.css`. This site deliberately does not, per the note at the
 * top of custom.css, so the one glyph that earns its keep here is copied
 * rather than fetched. It is decorative, both marked `aria-hidden` and
 * outside the link text, so the accessible name stays the word "Showcase":
 * an outside review found this link once already and the fix for a link
 * that is not obvious enough is a stronger visual cue, not a longer name.
 */
const HOUSE_PATHS = [
  'M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8',
  'M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
]
</script>

<template>
  <a v-if="variant === 'bar'" class="wsu-showcase-link wsu-showcase-link--bar" :href="href">
    <svg class="wsu-showcase-link__icon" viewBox="0 0 24 24" aria-hidden="true">
      <path v-for="d in HOUSE_PATHS" :key="d" :d="d" />
    </svg>
    Showcase
  </a>
  <a v-else class="wsu-showcase-link wsu-showcase-link--screen" :href="href">
    <svg class="wsu-showcase-link__icon" viewBox="0 0 24 24" aria-hidden="true">
      <path v-for="d in HOUSE_PATHS" :key="d" :d="d" />
    </svg>
    Showcase
  </a>
</template>

<style scoped>
.wsu-showcase-link {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
  transition: color 0.25s;
}

.wsu-showcase-link__icon {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/**
 * The bar variant sits on custom.css's green .VPNavBar, not on a page
 * background, so it needs the same tokens every other bar control uses
 * rather than --vp-c-text-1, which is validated against the page and is
 * close to black: unreadable on --wsu-docs-bar. --wsu-docs-bar-muted is the
 * bar's own 5.92:1 default, matching .VPNavBarMenuLink, and hover moves to
 * --wsu-docs-bar-text for the same reason the active nav item does: the
 * default theme's hover color is --vp-c-brand-1, which on the bar is the
 * green the bar is made of.
 */
.wsu-showcase-link--bar {
  display: none;
  align-items: center;
  padding: 0 12px;
  line-height: var(--vp-nav-height);
  color: var(--wsu-docs-bar-muted);
}

.wsu-showcase-link--bar:hover {
  color: var(--wsu-docs-bar-text);
  background-color: var(--wsu-docs-bar-hover);
}

@media (min-width: 768px) {
  .wsu-showcase-link--bar {
    display: flex;
  }
}

/* The screen variant renders inside VPNavScreen, which custom.css leaves on
   the page's own colors rather than the bar's, so --vp-c-text-1 is the
   right token here, the same one VPNavScreenMenuLink uses unmodified. */
.wsu-showcase-link--screen {
  border-bottom: 1px solid var(--vp-c-divider);
  padding: 12px 0 11px;
  line-height: 24px;
  color: var(--vp-c-text-1);
}

.wsu-showcase-link--screen:hover {
  color: var(--vp-c-brand-1);
}
</style>
