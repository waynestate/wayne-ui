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
</script>

<template>
  <a v-if="variant === 'bar'" class="wsu-showcase-link wsu-showcase-link--bar" :href="href">
    Showcase
  </a>
  <a v-else class="wsu-showcase-link wsu-showcase-link--screen" :href="href">Showcase</a>
</template>

<style scoped>
.wsu-showcase-link {
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
  transition: color 0.25s;
}

/**
 * The bar variant sits on custom.css's green .VPNavBar, not on a page
 * background, so it needs the same tokens every other bar control uses
 * rather than --vp-c-text-1, which is validated against the page and is
 * close to black: unreadable on --wsu-docs-bar. --wsu-docs-bar-muted is the
 * bar's own 5.92:1 default, matching .VPNavBarMenuLink, and hover moves to
 * --wsu-docs-bar-text for the same reason the active nav item does: the
 * default theme's hover colour is --vp-c-brand-1, which on the bar is the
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
   the page's own colours rather than the bar's, so --vp-c-text-1 is the
   right token here, the same one VPNavScreenMenuLink uses unmodified. */
.wsu-showcase-link--screen {
  display: block;
  border-bottom: 1px solid var(--vp-c-divider);
  padding: 12px 0 11px;
  line-height: 24px;
  color: var(--vp-c-text-1);
}

.wsu-showcase-link--screen:hover {
  color: var(--vp-c-brand-1);
}
</style>
