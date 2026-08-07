import { defineConfig } from 'vitepress'

import { bySlug, grouped } from './data/components.mjs'

/**
 * The documentation site.
 *
 * It serves three things that are not documentation and are load bearing:
 *
 *   /v2/*     the stylesheet bundle a no-build page links directly
 *   /r/*.json the shadcn-vue registry the CLI reads
 *   /assets/  nothing, deliberately. Sample code writes /assets/wayne-ui/… as
 *             the path a real install uses; the preview frames rewrite it.
 *
 * Both /v2 and /r are copied into public/ by scripts/collect-assets.mjs before
 * every dev and build run, so a URL that works locally is the URL that ships.
 */

/**
 * No `collapsed` key on any group, which is what keeps them non-collapsible.
 *
 * A collapsible group in the default theme renders `<div role="button">` with a
 * link inside it, which axe flags as nested-interactive: a screen reader gets a
 * button whose child is a link, and neither announces correctly. It only shows
 * up below the medium breakpoint, where the sidebar becomes the mobile menu.
 * The sidebar is longer this way and every entry works.
 */
const componentSidebar = grouped().map((group) => ({
  text: group.title,
  items: group.items.map((item) => ({
    text: item.title,
    link: `/components/${item.slug}`,
  })),
}))

const guide = [
  { text: 'What this is', link: '/' },
  /**
   * The landing page for the section, and the reason /docs/guide/ resolves.
   *
   * Every other guide is a folded directory index, so the directory that holds
   * them had no index of its own and Apache answered a request for it with a
   * bare 403 under `Options -Indexes`. A reader who trims a URL back to its
   * section is doing something ordinary and should get a page. The alternative
   * was a server directive, which would have meant either turning listings back
   * on or adding a redirect, and a page is more use than either.
   */
  { text: 'Choosing a path', link: '/guide/' },
  { text: 'Static HTML', link: '/guide/static-html' },
  { text: 'Raw PHP', link: '/guide/raw-php' },
  { text: 'Laravel and Blade', link: '/guide/laravel-blade' },
  { text: 'Laravel, Inertia and Vue', link: '/guide/laravel-inertia' },
  { text: 'Vue, no Laravel', link: '/guide/vue' },
]

/**
 * What a component page puts into the search index.
 *
 * The index is built from rendered markdown, and a component page's markdown is
 * a title and a single <ComponentDoc> tag. Everything a reader can see on the
 * page arrives at run time from the data module, so the indexer saw the title
 * and nothing else: twenty five of the thirty seven pages went in with no body
 * text at all. Searching "sortable" did not return the table page, "fieldset"
 * did not return the checkbox page, and "DataTable" did not return the page for
 * the component of that name. Anyone looking for a component by what it does
 * rather than by what it is called found nothing.
 *
 * This is the same text, taken from the same data module the page renders from,
 * so the two cannot describe different components. It is never displayed: the
 * search dialog shows the page and section titles, and this only decides which
 * pages match.
 *
 * The markup samples are in here as well as the prose. A class name is how
 * somebody arrives from a page they are already looking at, and `wsu-checkbox`
 * in a stylesheet is a better search than the word "checkbox" they would have
 * had to guess.
 */
const MARKUP = /class="([^"]*)"|<\/?([a-zA-Z][\w:.-]*)/g

function searchText(component) {
  const terms = new Set()

  for (const sample of Object.values(component.code ?? {})) {
    for (const [, classes, tag] of String(sample).matchAll(MARKUP)) {
      if (tag) terms.add(tag)
      for (const name of (classes ?? '').split(/\s+/)) if (name) terms.add(name)
    }
  }

  return [
    component.name,
    component.contract,
    component.summary,
    ...(component.notes ?? []),
    ...(component.a11y ?? []),
    ...Object.values(component.props ?? {})
      .flat()
      .map((row) => row.join(' ')),
    ...terms,
  ].join(' ')
}

const escapeHtml = (value) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const reference = [
  { text: 'Tokens', link: '/tokens' },
  { text: 'Theming', link: '/theming' },
  { text: 'Components', link: '/components/' },
  { text: 'Accessibility', link: '/accessibility' },
  { text: 'Upgrading from 1.x', link: '/migrating' },
  { text: 'Contributing', link: '/contributing' },
]

export default defineConfig({
  title: 'WayneUI',
  titleTemplate: ':title | WayneUI',
  description:
    'The Wayne State University design system. One set of brand tokens, one set of components, four ways to use them.',
  lang: 'en-US',

  /**
   * Served from /docs on the showcase site's own deployment.
   *
   * There is one application, not two. apps/site/citadel/public is the document
   * root Citadel deploys, and the built documentation sits inside it at
   * public/docs. Every asset URL, every router path and the search index are
   * built from this value, so it is the one place the subdirectory is written
   * down.
   *
   * Anything that is not built by VitePress has to carry the prefix itself:
   * `head` entries below, the frame markup in theme/components/Preview.vue, and
   * the raw anchors in the theme components. VitePress rewrites markdown links
   * and its own theme URLs, and nothing else.
   */
  base: '/docs/',

  /**
   * Clean URLs, resolved by DirectoryIndex rather than by a rewrite.
   *
   * VitePress emits guide/static-html.html and links to /docs/guide/static-html,
   * which normally needs a RewriteRule to bridge. This project has already paid
   * once for an Apache module that silently was not there, so the build folds
   * every page into its own directory instead: guide/static-html/index.html,
   * answered by the same `DirectoryIndex index.html` that already serves the
   * showcase site's own pages. See apps/site/scripts/pack-docs.mjs.
   *
   * The links here are unchanged either way, which is the point: the URLs are
   * the ones cleanUrls intends, and nothing loadable has to be present for them
   * to resolve.
   */
  cleanUrls: true,

  /**
   * Pinned, because the showcase site links here.
   *
   * That site runs on 4180 and builds its Docs link from a port it has to know
   * in advance. If VitePress picked the next free port, the link would work on
   * the machine that happened to start the two servers in the right order and
   * break everywhere else. strictPort makes a clash an error rather than a
   * silent move.
   *
   * The dev server carries `base` as well, so the local address is
   * http://localhost:4181/docs/ and not the bare root.
   */
  vite: {
    server: { port: 4181, strictPort: true },
  },

  // A broken link in a getting-started guide wastes someone's afternoon, so it
  // fails the build rather than shipping.
  ignoreDeadLinks: false,

  /**
   * Playwright writes an error-context.md beside every failed test, and
   * VitePress renders every markdown file under the source directory. A failing
   * run therefore published its own failure notes as pages of the
   * documentation, complete with entries in the search index, and they stayed
   * there until somebody emptied the directory. Both paths are already ignored
   * by git, which is why nobody saw them arrive.
   */
  srcExclude: ['test-results/**', 'playwright-report/**'],

  /**
   * `base` does not reach in here. VitePress rewrites the URLs it generates and
   * leaves `head` exactly as written, so the prefix is spelled out. A missing
   * one shows as a favicon that quietly resolves to the showcase site's mark
   * instead of this one, which looks right and is the wrong file.
   */
  head: [
    ['link', { rel: 'icon', href: '/docs/brand/mark.svg' }],
    ['meta', { name: 'theme-color', content: '#0c5449' }],

    /**
     * Take the theme the showcase site is already in.
     *
     * The two used to be separate origins and could not see each other's
     * storage. They are one origin now, and a reader who chose dark on the
     * showcase and clicked Docs would otherwise arrive in light, because
     * VitePress keeps its own choice under its own key.
     *
     * This runs before VitePress's appearance script, which VitePress appends
     * after everything in `head`, so the value is already in place by the time
     * that script reads it and the page paints once in the right theme. The
     * showcase's key is the authority: it is the one a reader sets from the
     * application chrome the whole site is advertising.
     *
     * Only a value this recognizes is copied across. Anything else is left
     * alone so that VitePress falls back to the operating system preference,
     * which is the same order the showcase site resolves in (ADR-0005).
     */
    [
      'script',
      { id: 'adopt-wsu-theme' },
      `;(() => {
         try {
           const stored = localStorage.getItem('wsu-theme')
           if (stored === 'wsu' || stored === 'wsu-dark')
             localStorage.setItem('vitepress-theme-appearance', stored === 'wsu-dark' ? 'dark' : 'light')
         } catch (e) {}
       })()`,
    ],
  ],

  markdown: {
    theme: { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' },
    lineNumbers: false,

    /**
     * Make code highlighting deterministic under load.
     *
     * Shiki abandons fine grained tokenization for a line that exceeds a 500 ms
     * budget, wall clock, and VitePress offers no way to change that number. On
     * a busy machine one line of one fence can blow the budget in one build and
     * not the next, so two builds of identical source disagree by a few token
     * spans, every content hash downstream of that fence changes, and
     * check-artefact-fresh reads the noise as the committed site being behind
     * its source. The 2.0.7 bump lost two rebuild cycles to exactly that, one
     * flake in the Inertia guide and one in the accessibility page, under a
     * load average the gates had just produced. Shiki reads the budget from the
     * options object each transformer may mutate in preprocess, which is the
     * one seam VitePress leaves open.
     */
    codeTransformers: [
      {
        name: 'wsu:deterministic-tokenization',
        preprocess(code, options) {
          options.tokenizeTimeLimit = 30000
        },
      },
    ],

    /**
     * Wrap every table in its own scroller.
     *
     * VitePress's own answer to a wide table is `display: block` on the table
     * element, which drops the table role out of the accessibility tree in more
     * than one browser and takes row and column association with it. The
     * scrolling belongs on a wrapper, and the wrapper needs tabindex so a
     * keyboard user can scroll it (2.1.1).
     */
    config(md) {
      const open = md.renderer.rules.table_open
      const close = md.renderer.rules.table_close

      md.renderer.rules.table_open = (tokens, idx, options, env, self) =>
        `<div class="vp-table-scroll" tabindex="0">` +
        (open ? open(tokens, idx, options, env, self) : self.renderToken(tokens, idx, options))

      md.renderer.rules.table_close = (tokens, idx, options, env, self) =>
        (close ? close(tokens, idx, options, env, self) : self.renderToken(tokens, idx, options)) +
        `</div>`
    },
  },

  themeConfig: {
    /**
     * The WayneUI mark, not the university shield.
     *
     * This site is the design system, not the university, and the showcase site
     * already identifies itself with the mark. Carrying the shield here made the
     * docs read as a separate property that happened to be about WayneUI.
     *
     * The reverse variant in both themes, not a light/dark pair: --wsu-chrome-bar
     * is #0c5449 in every theme, so the bar this sits on is green whichever way
     * the page resolves, and the green mark would lose its frame against it. The
     * reverse mark is white with the same gold tab, which is exactly what it was
     * drawn for.
     *
     * The alt is empty on purpose. The logo sits inside the home link next to
     * the site title, so naming it here would have a screen reader read the name
     * twice.
     */
    logo: { src: '/brand/mark-reverse.svg', alt: '' },
    siteTitle: 'WayneUI',

    /**
     * Four entries, not six.
     *
     * The default theme keeps the full horizontal nav down to 768px and does not
     * let it wrap. With the WCAG 1.4.12 text-spacing override applied, six
     * top-level items push the page sideways at that width, which is the
     * failure 1.4.12 exists to catch. The rest live in the Reference menu and in
     * the sidebar, which is where people find them anyway.
     */
    nav: [
      { text: 'Get started', link: '/guide/static-html', activeMatch: '/guide/' },
      { text: 'Tokens', link: '/tokens' },
      { text: 'Components', link: '/components/', activeMatch: '/components/' },
      {
        text: 'Reference',
        items: [
          { text: 'Theming', link: '/theming' },
          { text: 'Accessibility', link: '/accessibility' },
          { text: 'Upgrading from 1.x', link: '/migrating' },
          { text: 'Contributing', link: '/contributing' },
        ],
      },
    ],

    sidebar: {
      '/guide/': [
        { text: 'Getting started', items: guide },
        { text: 'Reference', items: reference },
      ],
      '/components/': [
        { text: 'Components', items: [{ text: 'All components', link: '/components/' }] },
        ...componentSidebar,
      ],
      '/': [
        { text: 'Getting started', items: guide },
        { text: 'Reference', items: reference },
      ],
    },

    outline: { level: [2, 3], label: 'On this page' },

    search: {
      provider: 'local',
      options: {
        /**
         * Give the indexer what the page renders, not what its markdown says.
         *
         * VitePress renders each source file on its own to build the index, so
         * a page whose body is a component tag contributes an empty section.
         * The extra paragraph is appended to the rendered HTML rather than to
         * the markdown, because it is escaped text rather than markup and
         * running it back through markdown-it would let a bracket or an
         * underscore in a note change what got indexed.
         *
         * The two branches that are not the component pages are VitePress's own
         * default, kept because replacing _render replaces it.
         */
        _render(src, env, md) {
          const html = md.render(src, env)
          if (env.frontmatter?.search === false) return ''

          const slug = env.relativePath.match(/^components\/(.+)\.md$/)?.[1]
          const component = slug && bySlug[slug]

          return component ? `${html}<p>${escapeHtml(searchText(component))}</p>` : html
        },
      },
    },

    editLink: {
      pattern: 'https://git.wayne.edu/enterprise-apps/wayne-ui/-/edit/main/apps/docs/:path',
      // Says GitLab because the link goes to one, and a reader who is not
      // signed in lands on a sign-in page rather than an editor. That is
      // correct for an internal design system, whose readers have WSU GitLab
      // accounts, but the old label promised an edit form to everybody and
      // delivered a login to anyone who had not signed in that day.
      text: 'Edit this page in GitLab',
    },

    footer: {
      message:
        'MIT licensed. Wayne State trademarks are not covered by that license. ' +
        '<a href="https://wayne.edu/accessibility/">Accessibility at Wayne State</a>',
      copyright: `Copyright ${new Date().getFullYear()} Wayne State University`,
    },

    docFooter: { prev: 'Previous', next: 'Next' },

    // The default is "Return to top", which is a link that scrolls rather than
    // navigates. Naming it as an action is closer to what it does.
    returnToTopLabel: 'Back to top',
    sidebarMenuLabel: 'Menu',
    darkModeSwitchLabel: 'Appearance',
    lightModeSwitchTitle: 'Switch to light theme',
    darkModeSwitchTitle: 'Switch to dark theme',
  },

  // The paths in a VitePress sitemap are written without `base`, so the prefix
  // has to be part of the hostname or every entry points at a showcase page
  // that does not exist.
  sitemap: { hostname: 'https://wayneui.apps.wayne.edu/docs/' },
})
