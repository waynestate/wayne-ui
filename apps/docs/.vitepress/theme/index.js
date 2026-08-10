/**
 * The docs theme.
 *
 * VitePress's default theme with WSU color and a handful of accessibility
 * corrections, rather than a theme of our own. The site is documentation, and
 * the effort belongs in the pages.
 *
 * The components registered here are the ones markdown pages use directly.
 */
import { h, nextTick, onMounted, onUnmounted, watch } from 'vue'
import DefaultTheme from 'vitepress/theme'
import { useData, useRoute } from 'vitepress'

import { nameScrollableCodeBlocks } from './code-blocks'
import { containMobileNav } from './mobile-nav'
import { hideSearchShortcutHint } from './search-hint'
import { demoteSidebarGroupHeadings } from './sidebar-headings'
import CodeTabs from './components/CodeTabs.vue'
import ComponentDoc from './components/ComponentDoc.vue'
import ComponentIndex from './components/ComponentIndex.vue'
import ContrastTable from './components/ContrastTable.vue'
import Preview from './components/Preview.vue'
import ShowcaseLink from './components/ShowcaseLink.vue'
import TokenTable from './components/TokenTable.vue'
import TokenSummary from './components/TokenSummary.vue'

// Written by scripts/collect-assets.mjs, which `predev` and `prebuild` run. It
// is the @font-face set lifted straight out of the built bundle, so the docs are
// set in the same Lato the design system ships rather than in a transcription of
// it that can drift.
import './generated/fonts.css'
import './custom.css'

export default {
  extends: DefaultTheme,

  /**
   * "Docs" beside the site title.
   *
   * WayneUI is the design system; this site is one of the things under that
   * name, next to the showcase site and the registry. Saying which one you are
   * looking at belongs in the lockup rather than in the page title alone.
   *
   * Through the theme's own `nav-bar-title-after` slot, so it is real text in
   * the document: a pseudo-element would not be selectable, would not be read
   * out, and would not survive a copied heading. The home link wraps only the
   * mark and the name, so this sits outside the link and is not part of its
   * accessible name.
   */
  Layout: () =>
    h(DefaultTheme.Layout, null, {
      'nav-bar-title-after': () => h('span', { class: 'wsu-docs-subtitle' }, 'Docs'),
      'nav-bar-content-after': () => h(ShowcaseLink, { variant: 'bar' }),
      'nav-screen-content-after': () => h(ShowcaseLink, { variant: 'screen' }),
    }),

  /**
   * Write the appearance choice back to the key the showcase site reads.
   *
   * The other half of the head script in config.mjs. That one brings the
   * showcase's choice in before first paint; this one sends a change made here
   * back out, so a reader who switches to dark in the docs and then follows a
   * link to the components gallery does not land in light and have to switch
   * again. One origin, one choice, whichever half of it they were on when they
   * made it.
   *
   * What gets written is VitePress's stored preference rather than the theme
   * that came out of it, and the difference matters. VitePress records 'auto'
   * when the choice happens to agree with the operating system, and 'auto' on
   * the showcase side is the absence of a stored value (ADR-0005). Copying the
   * resolved theme instead would pin the showcase to dark for a reader who had
   * only ever asked to follow their machine, and the two would disagree the
   * next time the machine changed its mind.
   *
   * flush: 'post', because the value is read back out of storage. VitePress
   * persists it from a watcher of its own, and a pre-flush watcher here would
   * read whatever was there before this change.
   */
  setup() {
    const { isDark } = useData()

    watch(
      isDark,
      () => {
        try {
          const preference = localStorage.getItem('vitepress-theme-appearance')
          if (preference === 'light') localStorage.setItem('wsu-theme', 'wsu')
          else if (preference === 'dark') localStorage.setItem('wsu-theme', 'wsu-dark')
          else localStorage.removeItem('wsu-theme')
        } catch (e) {
          // Storage can be unavailable in a private window. The page still
          // works; the choice just does not survive the next navigation.
        }
      },
      { flush: 'post' },
    )

    /**
     * The two keyboard corrections, both of which need a live document.
     *
     * They are wired here rather than in enhanceApp because enhanceApp also
     * runs during the static render, where there is no document to listen on
     * and no layout to measure.
     *
     * A route change replaces the page body, so the code blocks are read again
     * after the new one has been laid out: nextTick gets the markup, the frame
     * after it gets the widths. The mobile navigation listener is on the
     * document and survives navigation on its own.
     */
    const route = useRoute()

    let release = () => {}

    onMounted(() => {
      release = containMobileNav()
      requestAnimationFrame(nameScrollableCodeBlocks)
      requestAnimationFrame(hideSearchShortcutHint)
      demoteSidebarGroupHeadings()
    })

    onUnmounted(() => release())

    watch(
      () => route.path,
      () =>
        nextTick(() => {
          requestAnimationFrame(nameScrollableCodeBlocks)
          demoteSidebarGroupHeadings()
        }),
    )
  },

  enhanceApp({ app }) {
    app.component('CodeTabs', CodeTabs)
    app.component('ComponentDoc', ComponentDoc)
    app.component('ComponentIndex', ComponentIndex)
    app.component('ContrastTable', ContrastTable)
    app.component('Preview', Preview)
    app.component('TokenTable', TokenTable)
    app.component('TokenSummary', TokenSummary)
  },
}
