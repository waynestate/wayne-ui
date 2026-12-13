/**
 * The things more than one page needs to agree on.
 */

/**
 * Where the documentation lives.
 *
 * One constant, because every link on this site goes through it, so moving the
 * docs is one edit rather than a search.
 *
 * It is a path rather than a URL now. The documentation is part of this
 * deployment, served from /docs out of the same document root, so a link to it
 * is a link within this site and should not name a host. That also means it
 * follows the deployment wherever it goes instead of pointing at whichever
 * hostname was true when this line was written.
 *
 * In dev it still points at the local VitePress server, which runs on its own
 * port and now carries the same /docs prefix. Following a Docs link straight
 * out to production while you are working on the documentation is the wrong
 * destination every time, and it is the kind of thing nobody notices until they
 * have read the published page twice wondering why their edit did not appear.
 * Run `pnpm dev` in apps/docs alongside this site; the port is pinned there.
 *
 * VITE_DOCS_BASE overrides both, for a preview build served from somewhere
 * else.
 */
const DOCS_DEFAULT = import.meta.env?.DEV ? 'http://localhost:4181/docs' : '/docs'

export const DOCS = (import.meta.env?.VITE_DOCS_BASE ?? DOCS_DEFAULT).replace(/\/$/, '')

export const REPO = 'https://git.wayne.edu/enterprise-apps/wayne-ui'

/**
 * The bar's own navigation. Five items, not nine.
 *
 * Docs sits here rather than being reached from inside a page. It is where a
 * reader goes to actually install the thing, and burying the one destination
 * that answers "how do I use this" behind a landing page is the mistake this
 * site exists to avoid.
 *
 * The icons are decorative: every item keeps its word, and the glyph is hidden
 * from assistive technology. They are there to make the bar scannable at a
 * glance, not to replace the labels. An icon-only bar is a memory test.
 */
export const NAV = [
  { label: 'Overview', href: '/overview/', icon: 'info' },
  { label: 'Components', href: '/components/', icon: 'component' },
  { label: 'Templates', href: '/templates/', icon: 'layout-template' },
  { label: 'Tokens', href: '/tokens/', icon: 'palette' },
  { label: 'Docs', href: `${DOCS}/`, icon: 'book-open' },
  { label: 'Accessibility', href: '/accessibility/', icon: 'accessibility' },
]

/**
 * The four consumer paths.
 *
 * The order is deliberate: least infrastructure first. A reader arrives
 * knowing which one they are and should find it without reading the others.
 */
export const PATHS = [
  {
    id: 'static-html',
    title: 'Static HTML',
    lede: 'No build step, no framework, no package manager.',
    install: 'Copy three files.',
    // The closing tag is assembled so this file stays valid JavaScript to a
    // reader and to ESLint. Escaping it works in a plain module and is
    // reported as an unnecessary escape; splitting it is neither.
    code: `<link rel="stylesheet" href="wayne-ui.css">
<script src="wayne-ui-theme.js" type="module"></${'script'}>

<button class="wsu-btn wsu-btn--primary">Add course</button>`,
    lang: 'html',
    guide: '/guide/static-html',
    icon: 'file-text',
  },
  {
    id: 'raw-php',
    title: 'Raw PHP',
    lede: 'One require. No Composer, no autoloader, no container.',
    install: 'require the standalone helpers.',
    code: `<?php require 'wayne-ui.php'; ?>

<?= wsu_app_shell_open(['title' => 'Course Registration']) ?>
  <?= wsu_button('Add course', ['variant' => 'primary']) ?>
<?= wsu_app_shell_close() ?>`,
    lang: 'php',
    guide: '/guide/raw-php',
    icon: 'file-text',
  },
  {
    id: 'laravel-blade',
    title: 'Laravel and Blade',
    lede: 'A provider, 28 Blade components, request-scoped breadcrumbs.',
    install: 'composer require waynestate/wayne-ui',
    code: `<x-wsu::app-shell title="Course Registration">
    <x-wsu::page-header title="Select courses" />
    <x-wsu::button variant="primary">Add course</x-wsu::button>
</x-wsu::app-shell>`,
    lang: 'blade',
    guide: '/guide/laravel-blade',
    icon: 'clipboard-list',
  },
  {
    id: 'laravel-inertia',
    title: 'Laravel, Inertia and Vue',
    lede: '35 Vue 3 components, no CSS emitted, one plugin.',
    install: 'pnpm add @waynestate/wayne-ui-vue @waynestate/wayne-ui-css',
    code: `<AppShell>
  <PageHeader title="Select courses" />
  <Button variant="primary">Add course</Button>
</AppShell>`,
    lang: 'vue',
    guide: '/guide/laravel-inertia',
    icon: 'graduation-cap',
  },
]

export const FOOTER_LINKS = [
  { label: 'Documentation', href: DOCS },
  { label: 'Part of the WSU stack', href: '/#party' },
  { label: 'Repository', href: REPO },
  { label: 'wayne.edu', href: 'https://wayne.edu/' },
  { label: 'Accessibility', href: 'https://wayne.edu/accessibility/' },
  { label: 'Privacy and University Policies', href: 'https://wayne.edu/policies' },
]

/** Marks the bar item for the page being viewed. Compared as a path prefix. */
export function navFor(current) {
  return NAV.map((item) => ({ ...item, current: current === item.href }))
}
