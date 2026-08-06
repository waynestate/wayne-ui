/**
 * One entry per documented component.
 *
 * The three code samples on every component page are the same component in the
 * three consumer languages, and they are checked rather than trusted:
 * components.data.mjs pulls every `wsu-` class name out of all three and fails
 * the build unless the contract or the shipped stylesheet defines it. That is
 * what stops this file drifting away from what the packages actually render.
 *
 * `contract` names the key in contract/markup-contract.json whose recorded tags
 * and ARIA attributes are shown on the page. Not every component appears in the
 * two static templates, so it is optional.
 *
 * Icon URLs are written as /assets/wayne-ui/icons.svg because that is where a
 * Laravel or static install puts the sprite. The preview renderer rewrites the
 * prefix to /v2, which is where this site serves the real one.
 */

export const GROUPS = [
  { id: 'chrome', title: 'Chrome', lede: 'The frame around an application. Layout, navigation, identity.' },
  { id: 'content', title: 'Content', lede: 'What goes inside main.' },
  { id: 'forms', title: 'Forms', lede: 'Every control carries its own label, hint and error wiring.' },
  { id: 'feedback', title: 'Feedback', lede: 'Telling someone what happened, or that nothing is there.' },
]

export const components = [
  /* ==================================================================== chrome */

  {
    slug: 'app-shell',
    name: 'AppShell',
    title: 'App shell',
    group: 'chrome',
    contract: 'wsu-shell',
    summary:
      'The page frame: ribbon, bar, body, footer. A four-row grid where the body takes the remaining height, so a short page still puts its footer at the bottom of the viewport.',
    notes: [
      'On the Blade path the shell owns the whole document, from <html> to </html>. The head is where the pre-paint theme script, the viewport meta and the stylesheet order live, and every one of those was something a 1.x consumer had to copy into their own layout and keep in step by hand.',
      'main carries tabindex="-1". Without it the browser scrolls to main when the skip link is used and leaves focus on body, so the next Tab goes back to the top of the page. The skip link then looks like it works for a mouse user and does nothing for a keyboard one.',
      'Nothing here depends on a magic offset. 1.x compensated for its fixed navbar with body { margin-top: 50px } and a sidebar at top: 51px, numbers that break the moment a nav item wraps or someone raises the text size.',
    ],
    a11y: [
      'One h1 per page, rendered by the page header, never by the shell.',
      'The skip link is the first thing in the tab order (2.4.1).',
      'lang is set on html (3.1.1).',
    ],
    preview: `<div class="wsu-shell wsu-shell--sidebar" style="min-block-size:15rem">
  <header class="wsu-app-bar wsu-app-bar--compact">
    <div class="wsu-app-bar__inner">
      <a class="wsu-app-bar__brand" href="#">Course Registration</a>
      <div class="wsu-app-bar__end"></div>
    </div>
  </header>
  <div class="wsu-shell__body">
    <nav class="wsu-sidebar" aria-label="Sections">
      <div class="wsu-sidebar__inner">
        <ul class="wsu-sidebar__list">
          <li><a class="wsu-sidebar__link" href="#" aria-current="page">Select courses</a></li>
          <li><a class="wsu-sidebar__link" href="#">My schedule</a></li>
        </ul>
      </div>
    </nav>
    <main class="wsu-shell__main" tabindex="-1">
      <div class="wsu-page-header">
        <div><h1 class="wsu-page-header__title">Select courses</h1></div>
      </div>
      <p class="wsu-prose">Page content.</p>
    </main>
  </div>
  <footer class="wsu-footer">
    <div class="wsu-footer__inner">
      <p class="wsu-footer__meta">&copy; 2026 Wayne State University</p>
    </div>
  </footer>
</div>`,
    code: {
      html: `<a class="wsu-skip-link" href="#main">Skip to main content</a>

<div class="wsu-shell wsu-shell--sidebar">
  <header class="wsu-app-bar wsu-app-bar--compact">…</header>

  <div class="wsu-shell__body">
    <nav class="wsu-sidebar" id="app-sidebar" aria-label="Sections" hidden tabindex="-1">…</nav>

    <main class="wsu-shell__main" id="main" tabindex="-1">
      …
    </main>
  </div>

  <footer class="wsu-footer">…</footer>
</div>`,
      blade: `<x-wsu::app-shell title="Select courses">
    {{-- The bar, sidebar, breadcrumbs, page header and footer are rendered
         for you. Slots override any of them. --}}
    <p>Page content.</p>
</x-wsu::app-shell>`,
      vue: `<AppShell main-id="main">
  <template #bar><AppBar title="Course Registration" /></template>

  <template #sidebar>
    <Sidebar label="Sections">
      <SidebarNav :items="sections" />
    </Sidebar>
  </template>

  <PageHeader title="Select courses" />
  <p>Page content.</p>

  <template #footer><Footer :links="footerLinks" /></template>
</AppShell>`,
    },
    props: {
      blade: [
        ['title', 'null', 'Sets the document title. Falls back to the breadcrumb trail, then the application name.'],
        ['template', "config('wayne-ui.template')", '"internal" or "public". Selects the chrome, the stylesheet and the favicon together.'],
        ['layout', 'inferred', '"sidebar", "plain" or "centered". Inferred from whether a sidebar exists.'],
        ['page-header', 'true', 'Set false to place your own h1 on a page that also pushes crumbs.'],
        ['main', "'main'", 'id of the main element. Must match the skip link target.'],
      ],
      vue: [
        ['sidebar', 'Boolean, inferred', 'Two-column layout. Inferred from the sidebar slot; set it explicitly when the slot is present but conditionally empty.'],
        ['centered', 'Boolean, false', 'Centered single-purpose page: sign-in, an error, a confirmation.'],
        ['panel', 'Boolean, false', 'Wraps the content in .wsu-shell__panel. Only meaningful when centered.'],
        ['mainId', "String, 'main'", 'Must match the SkipLink target.'],
      ],
    },
  },

  {
    slug: 'app-bar',
    name: 'AppBar',
    title: 'App bar',
    group: 'chrome',
    contract: 'wsu-app-bar',
    summary:
      'One bar carrying the shield, the application name, the application navigation, search, the theme switch and the signed-in user.',
    notes: [
      'One bar, not three. Stacking a full university masthead, a wayne.edu search box and an application bar spends roughly 140px of vertical space before the user reaches anything they came for. On the internal template the shield establishes Wayne State, the application name establishes the tool, and the rest of the bar belongs to the tool.',
      'On the public template the official masthead sits above this bar, so the shield and divider are dropped rather than being the second and third WSU marks on the page, and the application search becomes an expanding field rather than a second permanent box next to wayne.edu\'s.',
      'The current item is marked with aria-current and styled off that attribute. There is no parallel .active class, so the visible state and the announced state are one fact.',
    ],
    a11y: [
      'aria-current="page" on the current item, never a class (1.4.1, 4.1.2).',
      'The menu button and the search toggle are icon-only and each carries a .wsu-sr-only name. The theme toggle is named by aria-label instead, since its text changes with the theme and wayne-ui-css/theme keeps one attribute in sync rather than swapping a text node; verified live that this is also what a screen reader gets on every path, including Blade, whose markup additionally carries a .wsu-sr-only span that the shared runtime\'s aria-label supersedes the moment it runs, since aria-label always wins the accessible name over element content (4.1.2).',
      'nav is labeled "Primary" so a screen reader\'s landmark list distinguishes it from the sidebar.',
    ],
    preview: `<header class="wsu-app-bar wsu-app-bar--compact">
  <div class="wsu-app-bar__inner">
    <button class="wsu-btn wsu-btn--icon wsu-app-bar__toggle wsu-app-bar__toggle--nav" type="button">
      <span class="wsu-sr-only">Open navigation menu</span>
      <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-menu"/></svg>
    </button>
    <a class="wsu-app-bar__mark" href="https://wayne.edu/">
      <img src="/assets/wayne-ui/marks/wsu-shield.svg" alt="Wayne State University" width="72" height="65">
    </a>
    <span class="wsu-app-bar__divider" aria-hidden="true"></span>
    <a class="wsu-app-bar__brand" href="#">Course Registration</a>
    <nav class="wsu-app-bar__nav" aria-label="Primary">
      <a class="wsu-app-bar__item" href="#" aria-current="page">Term</a>
      <a class="wsu-app-bar__item" href="#">Catalog</a>
    </nav>
    <div class="wsu-app-bar__end">
      <button class="wsu-btn wsu-btn--icon wsu-app-bar__toggle" type="button" data-wsu-theme-toggle>
        <svg class="wsu-icon" aria-hidden="true" data-wsu-theme-icon="light"><use href="/assets/wayne-ui/icons.svg#wsu-moon"/></svg>
        <svg class="wsu-icon" aria-hidden="true" data-wsu-theme-icon="dark" hidden><use href="/assets/wayne-ui/icons.svg#wsu-sun"/></svg>
      </button>
      <span class="wsu-app-bar__user">
        <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-user"/></svg>
        <span>ee6515</span>
      </span>
    </div>
  </div>
</header>`,
    code: {
      html: `<header class="wsu-app-bar wsu-app-bar--compact">
  <div class="wsu-app-bar__inner">

    <button class="wsu-btn wsu-btn--icon wsu-app-bar__toggle wsu-app-bar__toggle--nav"
            type="button" data-wsu-drawer-toggle="app-sidebar">
      <span class="wsu-sr-only">Open navigation menu</span>
      <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-menu"/></svg>
    </button>

    <a class="wsu-app-bar__mark" href="https://wayne.edu/">
      <img src="/assets/wayne-ui/marks/wsu-shield.svg" alt="Wayne State University" width="72" height="65">
    </a>
    <span class="wsu-app-bar__divider" aria-hidden="true"></span>

    <a class="wsu-app-bar__brand" href="/">Course Registration</a>

    <nav class="wsu-app-bar__nav" aria-label="Primary">
      <a class="wsu-app-bar__item" href="/term" aria-current="page">Term</a>
      <a class="wsu-app-bar__item" href="/catalog">Catalog</a>
    </nav>

    <div class="wsu-app-bar__end">

      <button class="wsu-btn wsu-btn--icon wsu-app-bar__toggle" type="button" data-wsu-theme-toggle>
        <svg class="wsu-icon" aria-hidden="true" data-wsu-theme-icon="light"><use href="/assets/wayne-ui/icons.svg#wsu-moon"/></svg>
        <svg class="wsu-icon" aria-hidden="true" data-wsu-theme-icon="dark" hidden><use href="/assets/wayne-ui/icons.svg#wsu-sun"/></svg>
      </button>

      <span class="wsu-app-bar__user">
        <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-user"/></svg>
        <span>ee6515</span>
      </span>
    </div>
  </div>
</header>`,
      blade: `{{-- Rendered by <x-wsu::app-shell>. Use it directly only when the
     application owns its own document. --}}
<x-wsu::app-bar
    brand="Course Registration"
    home="/"
    :nav="[
        ['label' => 'Term', 'url' => '/term', 'route' => 'term.*'],
        ['label' => 'Catalog', 'url' => '/catalog', 'route' => 'catalog.*'],
    ]" />`,
      vue: `<AppBar
  title="Course Registration"
  title-href="/"
  mark="/assets/wayne-ui/marks/wsu-shield.svg"
  :nav="[
    { label: 'Term', href: '/term', current: true },
    { label: 'Catalog', href: '/catalog' },
  ]"
  search
  search-action="/search"
  user="ee6515"
/>`,
    },
    props: {
      blade: [
        ['brand', 'application name', 'The tool\'s name. Links to `home`.'],
        ['nav', "config('wayne-ui.nav')", 'Array of items. `route` decides which is current, via WSU\\WayneUi\\Support\\Nav.'],
        ['search', "config('wayne-ui.search.enabled')", 'Application search, not wayne.edu search.'],
        ['user', 'the signed-in user', 'Resolved from the auth user using the attribute list in config.'],
        ['theme-toggle', 'true', 'The light and dark switch.'],
      ],
      vue: [
        ['variant', "String, 'compact'", '"compact" for internal, "default" when a masthead sits above.'],
        ['title / titleHref', 'String', 'The application, not the university.'],
        ['nav / navLabel', "Array, [] / 'Primary'", '[{ label, href, current }].'],
        ['drawer', "String, 'app-sidebar'", 'id of the Sidebar the menu button opens. Empty hides the button.'],
        ['search / searchVariant', "Boolean, false / 'inline'", '"expandable" where a wayne.edu search box is already on the page.'],
        ['user', "String, ''", 'Shown as a static identity rather than a menu.'],
      ],
    },
  },

  {
    slug: 'sidebar',
    name: 'Sidebar',
    title: 'Sidebar',
    group: 'chrome',
    contract: 'wsu-sidebar',
    summary: 'Section navigation. Docked at desktop widths, a drawer below them.',
    notes: [
      'Label it for what it holds. "Sections" or "Filters", not "Navigation": a screen reader already announces the role, so aria-label="Navigation" produces "Navigation navigation".',
      'The drawer is opened by the bar\'s menu button and closed by Escape, the backdrop or the close button. Focus moves into the drawer on open and back to the button on close, and the runtime that does this is the same wayne-ui-theme.js the static path uses.',
      'The close button is hidden by the stylesheet where the sidebar is docked, because at that width there is nothing to close.',
      'AppBar\'s own nav is display:none below 768px, and the drawer is the only place left to reach it at that width, so this repeats those same links under wsu-sidebar__primary-nav. The stylesheet hides the repeat again once the sidebar docks, where the bar\'s own copy is back.',
    ],
    a11y: [
      'hidden on the nav until opened, so a closed drawer is genuinely out of the tab order (2.4.3).',
      'tabindex="-1" so focus can be moved to the drawer itself.',
      'The list is labeled by its heading with aria-labelledby.',
    ],
    preview: `<nav class="wsu-sidebar" aria-label="Sections" style="position:static;block-size:auto">
  <div class="wsu-sidebar__inner">
    <p class="wsu-sidebar__heading" id="p-registration">Registration</p>
    <ul class="wsu-sidebar__list" aria-labelledby="p-registration">
      <li><a class="wsu-sidebar__link" href="#" aria-current="page">
        <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-clipboard-list"/></svg>
        Select courses</a></li>
      <li><a class="wsu-sidebar__link" href="#">
        <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-calendar"/></svg>
        My schedule</a></li>
    </ul>
  </div>
</nav>`,
    code: {
      html: `<div class="wsu-drawer-backdrop" data-wsu-drawer-backdrop="app-sidebar" hidden></div>

<nav class="wsu-sidebar" id="app-sidebar" aria-label="Sections" hidden tabindex="-1">
  <div class="wsu-sidebar__inner">
    <button class="wsu-btn wsu-btn--icon wsu-btn--ghost wsu-sidebar__close" type="button" data-wsu-drawer-close>
      <span class="wsu-sr-only">Close navigation menu</span>
      <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-x"/></svg>
    </button>

    <div class="wsu-sidebar__primary-nav">
      <ul class="wsu-sidebar__list" aria-label="Primary">
        <li><a class="wsu-sidebar__link" href="/term" aria-current="page">Term</a></li>
        <li><a class="wsu-sidebar__link" href="/catalog">Catalog</a></li>
      </ul>
    </div>

    <div>
      <p class="wsu-sidebar__heading" id="nav-registration">Registration</p>
      <ul class="wsu-sidebar__list" aria-labelledby="nav-registration">
        <li><a class="wsu-sidebar__link" href="/courses" aria-current="page">
          <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-clipboard-list"/></svg>
          Select courses</a></li>
        <li><a class="wsu-sidebar__link" href="/schedule">
          <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-calendar"/></svg>
          My schedule</a></li>
      </ul>
    </div>
  </div>
</nav>`,
      blade: `{{-- nav defaults to config('wayne-ui.nav'), the same list AppBar reads,
     so the drawer's copy of Term and Catalog stays in step with the bar's
     own without repeating the array here. --}}
<x-wsu::sidebar label="Sections" :items="[
    ['heading' => 'Registration', 'items' => [
        ['label' => 'Select courses', 'url' => '/courses', 'route' => 'courses.*', 'icon' => 'clipboard-list'],
        ['label' => 'My schedule', 'url' => '/schedule', 'route' => 'schedule.*', 'icon' => 'calendar'],
    ]],
]" />`,
      vue: `<Sidebar label="Sections">
  <template #primary-nav>
    <li><a class="wsu-sidebar__link" href="/term" aria-current="page">Term</a></li>
    <li><a class="wsu-sidebar__link" href="/catalog">Catalog</a></li>
  </template>

  <SidebarNav
    heading="Registration"
    :items="[
      { label: 'Select courses', href: '/courses', icon: 'clipboard-list', current: true },
      { label: 'My schedule', href: '/schedule', icon: 'calendar' },
    ]"
  />
</Sidebar>`,
    },
    props: {
      blade: [
        ['id', "'app-sidebar'", 'Must match the bar\'s drawer target.'],
        ['label', "config('wayne-ui.sidebar.label')", 'Names the landmark.'],
        ['items', "config('wayne-ui.sidebar.items')", 'Flat items, or groups with a heading. One level of nesting.'],
        ['nav', "config('wayne-ui.nav')", 'AppBar\'s own items, repeated here for the widths at which the bar hides them.'],
        ['navLabel', "'Primary'", 'Names the repeated list. There is no heading to point aria-labelledby at.'],
      ],
      vue: [
        ['id', "String, 'app-sidebar'", 'Must match AppBar\'s drawer prop.'],
        ['label', "String, 'Sections'", 'Names the landmark.'],
        ['closeLabel', "String, 'Close navigation menu'", 'Accessible name for the drawer close button.'],
        ['primaryNavLabel', "String, 'Primary'", 'Names the primary-nav slot\'s list.'],
        ['SidebarNav items', 'Array, []', '[{ label, href, icon, current, children }].'],
        ['SidebarNav linkAs', "String, 'a'", 'Inertia Link or RouterLink.'],
      ],
    },
  },

  {
    slug: 'breadcrumbs',
    name: 'Breadcrumbs',
    title: 'Breadcrumbs',
    group: 'chrome',
    contract: 'wsu-breadcrumbs',
    summary: 'Where this page sits. The last crumb is the current page and is not a link.',
    notes: [
      'The separator is an aria-hidden svg inside the li. 1.x rendered separators as literal text in the list, so a screen reader read "Home, slash, Registration, slash, Select courses". The ol already conveys the hierarchy.',
      'aria-current="page" goes on the last item and it is not a link. A link to the page you are on is a link that does nothing, and 2.4.8 is satisfied by marking position rather than by offering a no-op.',
      'On the Blade path a controller pushes crumbs and the layout says nothing about them. Rendering the trail does not consume it, so the page header can still read the last crumb for the h1.',
    ],
    a11y: [
      'nav labeled "Breadcrumb" (2.4.1, 4.1.2).',
      'An ordered list, so position and count are announced.',
      'aria-current="page" on the final item (2.4.8).',
    ],
    preview: `<nav class="wsu-breadcrumbs" aria-label="Breadcrumb">
  <ol class="wsu-breadcrumbs__list">
    <li class="wsu-breadcrumbs__item">
      <a class="wsu-breadcrumbs__link" href="#">Home</a>
      <svg class="wsu-icon wsu-breadcrumbs__separator" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-chevron-right"/></svg>
    </li>
    <li class="wsu-breadcrumbs__item">
      <a class="wsu-breadcrumbs__link" href="#">Registration</a>
      <svg class="wsu-icon wsu-breadcrumbs__separator" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-chevron-right"/></svg>
    </li>
    <li class="wsu-breadcrumbs__item"><span aria-current="page">Select courses</span></li>
  </ol>
</nav>`,
    code: {
      html: `<nav class="wsu-breadcrumbs" aria-label="Breadcrumb">
  <ol class="wsu-breadcrumbs__list">
    <li class="wsu-breadcrumbs__item">
      <a class="wsu-breadcrumbs__link" href="/">Home</a>
      <svg class="wsu-icon wsu-breadcrumbs__separator" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-chevron-right"/></svg>
    </li>
    <li class="wsu-breadcrumbs__item">
      <a class="wsu-breadcrumbs__link" href="/registration">Registration</a>
      <svg class="wsu-icon wsu-breadcrumbs__separator" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-chevron-right"/></svg>
    </li>
    <li class="wsu-breadcrumbs__item"><span aria-current="page">Select courses</span></li>
  </ol>
</nav>`,
      blade: `{{-- In the controller --}}
Breadcrumbs::push('Home', '/');
Breadcrumbs::push('Registration', route('registration.index'));
Breadcrumbs::pushAsHeading('Select courses');

{{-- In the view, or nowhere at all: <x-wsu::app-shell> renders it --}}
<x-wsu::breadcrumbs />`,
      vue: `<Breadcrumbs
  :items="[
    { label: 'Home', href: '/' },
    { label: 'Registration', href: '/registration' },
    { label: 'Select courses' },
  ]"
/>`,
    },
    props: {
      blade: [
        ['crumbs', 'the request-scoped service', 'Pass an array to render a trail the service does not know about.'],
        ['label', "'Breadcrumb'", 'Names the nav landmark.'],
      ],
      vue: [
        ['items', 'Array, []', '[{ label, href }]. The last item renders as the current page.'],
        ['label', "String, 'Breadcrumb'", 'Names the nav landmark.'],
        ['linkAs', "String, 'a'", 'Inertia Link or RouterLink.'],
      ],
    },
  },

  {
    slug: 'page-header',
    name: 'PageHeader',
    title: 'Page header',
    group: 'chrome',
    contract: 'wsu-page-header',
    summary: 'The page h1, an optional subtitle, and the actions that belong to the page as a whole.',
    notes: [
      'Exactly one h1 per page, and this is it. The shell renders no heading of its own. 1.x put the application name in an h1 in the header and the page title in another, so every page had two competing document outlines.',
      'On the Blade path the heading defaults to whatever the breadcrumb trail already implies, so pushing Breadcrumbs::pushAsHeading(\'Select courses\') sets the last crumb and the h1 together and they cannot say different things.',
    ],
    a11y: [
      'One h1 per page, always (2.4.6).',
      'The page title matching the h1 text is a page-authoring practice this component cannot enforce on its own, since <title> lives in the document head rather than in PageHeader: the Blade, raw-PHP and Vue examples all keep the two in sync, but the static-html example\'s own fixed <title> currently does not include the h1 text, confirmed live by reading document.title.',
      'Actions come after the heading in the DOM, in the order they are read.',
    ],
    preview: `<div class="wsu-page-header">
  <div>
    <h1 class="wsu-page-header__title">Select courses</h1>
    <p class="wsu-page-header__subtitle">Winter 2027, registration closes 8 November</p>
  </div>
  <div class="wsu-page-header__actions">
    <button class="wsu-btn wsu-btn--outline" type="button">
      <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-download"/></svg>
      Export
    </button>
    <button class="wsu-btn wsu-btn--primary" type="button">
      <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-plus"/></svg>
      Add course
    </button>
  </div>
</div>`,
    code: {
      html: `<div class="wsu-page-header">
  <div>
    <h1 class="wsu-page-header__title">Select courses</h1>
    <p class="wsu-page-header__subtitle">Winter 2027, registration closes 8 November</p>
  </div>
  <div class="wsu-page-header__actions">
    <button class="wsu-btn wsu-btn--outline" type="button">Export</button>
    <button class="wsu-btn wsu-btn--primary" type="button">Add course</button>
  </div>
</div>`,
      blade: `<x-wsu::page-header
    title="Select courses"
    subtitle="Winter 2027, registration closes 8 November">
    <x-slot:actions>
        <x-wsu::button variant="outline" icon="download">Export</x-wsu::button>
        <x-wsu::button variant="primary" icon="plus">Add course</x-wsu::button>
    </x-slot:actions>
</x-wsu::page-header>`,
      vue: `<PageHeader
  title="Select courses"
  subtitle="Winter 2027, registration closes 8 November"
>
  <template #actions>
    <Button variant="outline">Export</Button>
    <Button variant="primary">Add course</Button>
  </template>
</PageHeader>`,
    },
    props: {
      blade: [
        ['title', 'the breadcrumb heading', 'Falls back to Breadcrumbs::getHeading().'],
        ['subtitle', 'the breadcrumb subheading', 'Rendered under the title.'],
        ['level', '1', 'Only lower it if the page genuinely has its h1 elsewhere.'],
      ],
      vue: [
        ['title', "String, ''", 'Or use the default slot.'],
        ['subtitle', "String, ''", 'Or use the subtitle slot.'],
        ['level', 'Number, 1', 'Validated to 1 through 6.'],
      ],
    },
  },

  {
    slug: 'skip-link',
    name: 'SkipLink',
    title: 'Skip link',
    group: 'chrome',
    contract: 'wsu-skip-link',
    summary: 'WCAG 2.4.1. First thing in the tab order, invisible until focused.',
    notes: [
      'Render it before anything else in body. A skip link that comes after the navigation it exists to skip is decoration.',
      'Its target needs tabindex="-1", or the browser scrolls without moving focus and the next Tab returns to the top of the page.',
    ],
    a11y: [
      'Bypass Blocks (2.4.1).',
      'Visible on focus, which is what makes it a control rather than a hidden string (2.4.7).',
    ],
    preview: `<p class="wsu-prose">Press Tab with focus in this frame. The skip link appears first.</p>
<a class="wsu-skip-link" href="#demo-main" style="position:static;transform:none;inline-size:fit-content">Skip to main content</a>
<main class="wsu-shell__main" id="demo-main" tabindex="-1" style="padding:0;margin-block-start:1rem">
  <p class="wsu-prose">Focus lands here.</p>
</main>`,
    code: {
      html: `<body>
  <a class="wsu-skip-link" href="#main">Skip to main content</a>
  …
  <main class="wsu-shell__main" id="main" tabindex="-1">…</main>
</body>`,
      blade: `{{-- Rendered by <x-wsu::app-shell> unless you set wayne-ui.skip_link to false --}}
<x-wsu::skip-link target="main" />`,
      vue: `<SkipLink target="main" />`,
    },
    props: {
      blade: [['target', "'main'", 'id of the element focus should land on.']],
      vue: [['target', "String, 'main'", 'Must match AppShell\'s mainId.']],
    },
  },

  {
    slug: 'env-ribbon',
    name: 'EnvRibbon',
    title: 'Environment ribbon',
    group: 'chrome',
    contract: 'wsu-env-ribbon',
    summary: 'A strip saying which non-production environment this is.',
    notes: [
      '1.x signaled this by turning the whole navigation bar maroon, which is information carried by color alone. The color is kept here as the familiar cue, but the strip also says what it means, so the warning survives without color vision and in a printout.',
      'It renders nothing in production, so it can sit in the layout unconditionally.',
    ],
    a11y: [
      'role="status", so it is announced without interrupting (4.1.3).',
      'Text plus an icon, never color alone (1.4.1).',
    ],
    preview: `<div class="wsu-env-ribbon" role="status">
  <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-triangle-alert"/></svg>
  Staging, data here is not real
</div>`,
    code: {
      html: `<div class="wsu-env-ribbon" role="status">
  <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-triangle-alert"/></svg>
  Staging, data here is not real
</div>`,
      blade: `{{-- Reads APP_ENV and the wayne-ui.environment config. Renders nothing
     in production. --}}
<x-wsu::env-ribbon />`,
      vue: `<EnvRibbon :environment="page.props.wayneUi.environment.name" />`,
    },
    props: {
      blade: [
        ['label', "config('wayne-ui.environment.labels')", 'Overrides the generated wording.'],
        ['when', 'not production', 'Force the ribbon on or off.'],
      ],
      vue: [
        ['environment', "String, 'production'", 'Typically import.meta.env.MODE or the shared APP_ENV value.'],
        ['production', "Array, ['production','prod']", 'Anything not listed shows the ribbon.'],
        ['label', "String, ''", 'Overrides the generated wording.'],
      ],
    },
  },

  {
    slug: 'footer',
    name: 'Footer',
    title: 'Footer',
    group: 'chrome',
    contract: 'wsu-footer',
    summary: 'The compact footer used by the internal template.',
    notes: [
      'Accessibility and privacy are in the default link list because the university is obliged to publish them. An application that quietly drops them is a compliance problem rather than a design choice.',
      'The default Warrior Strong mark is an empty div carrying its own role="img" and aria-label, styled with a themed background image (a light and a dark SVG, swapped on the theme attribute) rather than an <img>, because a mask resolves by luminance and washes out a mark filled in a fixed brand color. A caller-supplied unit lockup is a real <img> with alt text instead, since there is no fixed light/dark pair to swap for an arbitrary URL.',
      'Public applications get the official university footer instead. That one is @waynestate/wsufooter, and WayneUI does not fork or restyle its identity. The one exception: its own stylesheet never sets a color on its bare copyright text, so in dark theme that text falls through to the surrounding page and fails contrast. The adapter pins it to the same green the footer already uses for its links, and nothing else about the footer changes.',
    ],
    a11y: [
      'The mark is always a named image: role="img" plus aria-label for the default themed lockup, or a real alt on an <img> when a path or caller supplies a custom image URL instead (1.1.1).',
      'contentinfo landmark from the footer element.',
    ],
    preview: `<footer class="wsu-footer">
  <div class="wsu-footer__inner">
    <div class="wsu-footer__mark" role="img" aria-label="Warrior Strong"></div>
    <ul class="wsu-footer__links">
      <li><a href="https://wayne.edu/">wayne.edu</a></li>
      <li><a href="https://tech.wayne.edu/">Help Desk</a></li>
      <li><a href="https://wayne.edu/accessibility/">Accessibility</a></li>
      <li><a href="https://wayne.edu/policies">Privacy and University Policies</a></li>
    </ul>
    <p class="wsu-footer__meta">&copy; 2026 Wayne State University</p>
  </div>
</footer>`,
    code: {
      html: `<footer class="wsu-footer">
  <div class="wsu-footer__inner">
    <div class="wsu-footer__mark" role="img" aria-label="Warrior Strong"></div>
    <ul class="wsu-footer__links">
      <li><a href="https://wayne.edu/">wayne.edu</a></li>
      <li><a href="https://tech.wayne.edu/">Help Desk</a></li>
      <li><a href="https://wayne.edu/accessibility/">Accessibility</a></li>
      <li><a href="https://wayne.edu/policies">Privacy and University Policies</a></li>
    </ul>
    <p class="wsu-footer__meta">&copy; 2026 Wayne State University</p>
  </div>
</footer>`,
      blade: `{{-- Links come from config('wayne-ui.footer.links') --}}
<x-wsu::footer />`,
      vue: `<Footer
  :links="[
    { label: 'wayne.edu', href: 'https://wayne.edu/' },
    { label: 'Help Desk', href: 'https://tech.wayne.edu/' },
    { label: 'Accessibility', href: 'https://wayne.edu/accessibility/' },
    { label: 'Privacy and University Policies', href: 'https://wayne.edu/policies' },
  ]"
/>`,
    },
    props: {
      blade: [['links', "config('wayne-ui.footer.links')", 'Array of label and url.'], ['copyright', 'current year', 'Overrides the generated line.']],
      vue: [
        ['links', 'Array, []', '[{ label, href }].'],
        ['mark / markAlt', "Boolean|String, true", 'true shows the Warrior Strong mark, false hides it, a URL overrides it with a unit lockup.'],
        ['meta', "String, ''", 'Falls back to a copyright line for the current year.'],
      ],
    },
  },

  {
    slug: 'icon',
    name: 'Icon',
    title: 'Icon',
    group: 'chrome',
    summary: 'A symbol from the Lucide sprite, inheriting currentColor.',
    notes: [
      'One sprite of the icons actually in use, about 11 kB. 1.x shipped Font Awesome 4.7, six font files and roughly 1.2 MB, to draw a handful of glyphs.',
      'Decorative by default: aria-hidden="true" and no name, because the icon sits next to a label that already says the same thing. Give it a label only when the icon is the whole control, and then it becomes role="img" with a title.',
      'The search glass is mirrored in the sprite to match the official Wayne State icon. On a public page both are visible at once and two magnifiers facing opposite ways reads as a mistake.',
    ],
    a11y: [
      'aria-hidden by default, so an icon beside a label is not read twice (1.1.1).',
      'With a label it becomes role="img" with a title element.',
      'currentColor, so it meets whatever contrast its text meets.',
    ],
    preview: `<div style="display:flex;gap:1rem;align-items:center;flex-wrap:wrap">
  <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-menu"/></svg>
  <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-search"/></svg>
  <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-calendar"/></svg>
  <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-circle-check"/></svg>
  <svg class="wsu-icon wsu-icon--lg" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-book-open"/></svg>
</div>`,
    code: {
      html: `<!-- Beside a label: decorative -->
<svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-calendar"/></svg>

<!-- Carrying meaning on its own: named -->
<svg class="wsu-icon" role="img" aria-labelledby="i-open"><title id="i-open">Open</title>
  <use href="/assets/wayne-ui/icons.svg#wsu-circle-check"/></svg>`,
      blade: `<x-wsu::icon name="calendar" />

<x-wsu::icon name="circle-check" label="Open" />`,
      vue: `<Icon name="calendar" />

<Icon name="circle-check" label="Open" />

<!-- The sprite URL is provided once, by the plugin -->
<!-- app.use(WayneUI, { sprite: '/assets/wayne-ui/icons.svg' }) -->`,
    },
    props: {
      blade: [['name', 'required', 'Lucide name without the wsu- prefix.'], ['label', 'null', 'Set only when the icon is the whole meaning.']],
      vue: [['name', 'String, required', 'Lucide name without the wsu- prefix.'], ['label', "String, ''", 'Set only when the icon is the whole meaning.']],
    },
  },

  /* =================================================================== content */

  {
    slug: 'button',
    name: 'Button',
    title: 'Button',
    group: 'content',
    summary: 'Five variants, three sizes, and an icon-only form that insists on a name.',
    notes: [
      'A control that navigates must be an a, and a control that acts must be a button. Styling one to look like the other is fine. Using one where the other belongs breaks middle-click, open-in-new-tab, the screen reader\'s list of links and the difference between Enter and Space. 1.x shipped <a class="btn" href="#" onclick=…> throughout.',
      'type="button" is the default. An unqualified button inside a form is a submit button, and every Cancel that silently submits the form it was meant to abandon is that defect.',
      'An icon-only button without a label is meant to carry a .wsu-sr-only name instead of rendering unnamed. Blade raises InvalidArgumentException at render time, a hard failure a fresh template has no published callers to break. Vue cannot make label required without breaking every already-published caller that omits it on a plain, labeled button, so it instead warns in development when icon is set with no label; unlike Blade, an unnamed control still renders if the warning goes unread.',
      'Buttons take a 1px press on :active, at --wsu-duration-fast.',
    ],
    a11y: [
      'Minimum 44px target from --wsu-size-tap-min (2.5.5).',
      'Icon-only buttons are meant to carry a .wsu-sr-only name (4.1.2); Blade enforces this at render time, Vue only warns about it in development.',
      'A disabled link is not a thing in HTML, so the href is dropped and aria-disabled is set instead.',
    ],
    preview: `<div style="display:flex;flex-wrap:wrap;gap:.5rem;align-items:center">
  <button class="wsu-btn wsu-btn--primary" type="button">Primary</button>
  <button class="wsu-btn wsu-btn--accent" type="button">Accent</button>
  <button class="wsu-btn wsu-btn--outline" type="button">Outline</button>
  <button class="wsu-btn wsu-btn--ghost" type="button">Ghost</button>
  <button class="wsu-btn wsu-btn--danger" type="button">Danger</button>
  <button class="wsu-btn wsu-btn--primary" type="button" disabled>Disabled</button>
  <button class="wsu-btn wsu-btn--outline wsu-btn--sm" type="button">Small</button>
  <button class="wsu-btn wsu-btn--icon wsu-btn--ghost" type="button">
    <span class="wsu-sr-only">Settings</span>
    <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-settings"/></svg>
  </button>
</div>`,
    code: {
      html: `<button class="wsu-btn wsu-btn--primary" type="button">Add course</button>

<button class="wsu-btn wsu-btn--outline" type="button">
  <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-download"/></svg>
  Export
</button>

<!-- Icon only: the name is not optional -->
<button class="wsu-btn wsu-btn--icon wsu-btn--ghost" type="button">
  <span class="wsu-sr-only">Settings</span>
  <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-settings"/></svg>
</button>

<!-- Navigating, so an anchor -->
<a class="wsu-btn wsu-btn--primary" href="/courses/new">Add course</a>`,
      blade: `<x-wsu::button variant="primary">Add course</x-wsu::button>

<x-wsu::button variant="outline" icon="download">Export</x-wsu::button>

<x-wsu::button variant="ghost" icon="settings" icon-only label="Settings" />

<x-wsu::button variant="primary" href="/courses/new">Add course</x-wsu::button>

<x-wsu::button variant="primary" type="submit">Submit request</x-wsu::button>`,
      vue: `<Button variant="primary">Add course</Button>

<Button variant="outline">
  <Icon name="download" /> Export
</Button>

<Button variant="ghost" icon label="Settings">
  <Icon name="settings" />
</Button>

<Button as="a" href="/courses/new" variant="primary">Add course</Button>

<Button variant="primary" :loading="form.processing">Submit request</Button>`,
    },
    props: {
      blade: [
        ['variant', "'ghost'", 'primary, accent, outline, ghost or danger. Anything else falls back to ghost.'],
        ['size', 'null', 'sm or lg.'],
        ['href', 'null', 'Renders an anchor instead of a button.'],
        ['icon / iconAfter', 'null', 'Icon name, before or after the label.'],
        ['iconOnly + label', 'false', 'label is required when iconOnly is set, or the component throws.'],
        ['type', "'button'", 'Set to submit deliberately, never by omission.'],
      ],
      vue: [
        ['variant', "String, 'primary'", 'primary, accent, outline, ghost or danger.'],
        ['size', "String, ''", 'sm or lg.'],
        ['as / href', "String, 'button'", 'Set as="a" to navigate.'],
        ['icon + label', 'Boolean, false', 'Icon-only. label becomes the accessible name.'],
        ['loading', 'Boolean, false', 'Adds a spinner and aria-busy. The label stays put so the name is stable.'],
      ],
    },
  },

  {
    slug: 'badge',
    name: 'Badge',
    title: 'Badge',
    group: 'content',
    contract: 'wsu-badge',
    summary: 'A small status pill. The text is not optional.',
    notes: [
      'A badge is usually the only thing in its table cell, and its color is usually the only thing separating Open from Closed. A badge with no label is a colored dot, which is information carried by color alone.',
      'srLabel on the Blade component adds the context a sighted reader gets from the column header and a screen reader user, hearing the cell on its own, does not.',
    ],
    a11y: ['Text plus color, never color alone (1.4.1).', 'Every variant meets its declared contrast against the surface it sits on.'],
    preview: `<div style="display:flex;flex-wrap:wrap;gap:.5rem;align-items:center">
  <span class="wsu-badge wsu-badge--neutral">Neutral</span>
  <span class="wsu-badge wsu-badge--brand">Brand</span>
  <span class="wsu-badge wsu-badge--accent">Waitlist</span>
  <span class="wsu-badge wsu-badge--success">Open</span>
  <span class="wsu-badge wsu-badge--danger">Closed</span>
</div>`,
    code: {
      html: `<span class="wsu-badge wsu-badge--success">Open</span>
<span class="wsu-badge wsu-badge--danger">Closed</span>
<span class="wsu-badge wsu-badge--accent">Waitlist</span>`,
      blade: `<x-wsu::badge variant="success">Open</x-wsu::badge>

{{-- In a table cell, where the column header is not read with the cell --}}
<x-wsu::badge variant="danger" sr-label="Enrollment status:">Closed</x-wsu::badge>`,
      vue: `<Badge variant="success">Open</Badge>
<Badge variant="danger">Closed</Badge>`,
    },
    props: {
      blade: [
        ['variant', "'neutral'", 'neutral, brand, accent, success or danger.'],
        ['icon', 'null', 'Optional leading icon.'],
        ['srLabel', 'null', 'Context for a screen reader hearing the cell alone.'],
      ],
      vue: [['variant', "String, 'neutral'", 'neutral, brand, accent, success or danger.']],
    },
  },

  {
    slug: 'kbd',
    name: 'Kbd',
    title: 'Kbd',
    group: 'content',
    contract: 'wsu-kbd',
    summary: 'A literal keyboard key or shortcut, styled as a key cap.',
    notes: [
      '<kbd> already carries the right semantics on its own, so this exists only to give it the key-cap look every consumer path shares.',
      'Nothing here is interactive, and none of the target-size rules apply to a label nobody presses.',
    ],
    a11y: [
      'A key that carries the instruction, the Esc in "Press Esc to close", is the information itself and must never be aria-hidden: hiding it removes the one thing the sentence exists to say (1.3.1).',
      'The app bar\'s own hotkey glyph beside the search field is the one legitimate aria-hidden key cap, because the field\'s accessible description already says "Press Command or Control plus K" and the glyph only repeats it. It carries .wsu-app-bar__search-hint rather than .wsu-kbd for exactly that reason, so the two are never confused with one another in the markup contract and a real key cap can never be silently hidden by sharing a class with a decorative one.',
    ],
    preview: `<p class="wsu-prose">Press <kbd class="wsu-kbd">Esc</kbd> to close an open drawer or dialog.</p>`,
    code: {
      html: `<span>Press <kbd class="wsu-kbd">Esc</kbd> to close an open drawer or dialog</span>`,
      blade: `<span>Press <x-wsu::kbd>Esc</x-wsu::kbd> to close an open drawer or dialog</span>`,
      vue: `<span>Press <Kbd>Esc</Kbd> to close an open drawer or dialog</span>`,
    },
    props: {
      blade: [],
      vue: [],
    },
  },

  {
    slug: 'status-dot',
    name: 'StatusDot',
    title: 'Status dot',
    group: 'content',
    contract: 'wsu-status-dot',
    summary: 'A colored dot with a text label beside it. Five variants, matching Badge.',
    notes: [
      'The same division of labor as Badge: the word is the status, the color only reinforces it (1.4.1). The dot is generated by the stylesheet off wsu-status-dot__dot rather than passed as a slot, so there is no way to render one with no label next to it.',
      'Every variant carries the same neutral ring regardless of its own fill. --wsu-accent is validated for text sitting on top of it, not for its own edge against the page, and a dot this small has no text on top of it to fall back on: an unringed gold dot on a light surface all but disappears. The ring is --wsu-border-strong, the token already proven at 3:1 against both surfaces, not the decorative --wsu-border.',
    ],
    a11y: [
      'Text plus color, never color alone (1.4.1).',
      'wsu-status-dot__dot is generated, aria-hidden markup; the label beside it is what a screen reader announces.',
    ],
    preview: `<div style="display:flex;flex-wrap:wrap;gap:1rem;align-items:center">
  <span class="wsu-status-dot wsu-status-dot--neutral"><span class="wsu-status-dot__dot" aria-hidden="true"></span>Draft</span>
  <span class="wsu-status-dot wsu-status-dot--brand"><span class="wsu-status-dot__dot" aria-hidden="true"></span>In review</span>
  <span class="wsu-status-dot wsu-status-dot--accent"><span class="wsu-status-dot__dot" aria-hidden="true"></span>Waitlisted</span>
  <span class="wsu-status-dot wsu-status-dot--success"><span class="wsu-status-dot__dot" aria-hidden="true"></span>Registration open</span>
  <span class="wsu-status-dot wsu-status-dot--danger"><span class="wsu-status-dot__dot" aria-hidden="true"></span>Closed</span>
</div>`,
    code: {
      html: `<span class="wsu-status-dot wsu-status-dot--success">
  <span class="wsu-status-dot__dot" aria-hidden="true"></span>
  Registration open
</span>`,
      blade: `<x-wsu::status-dot variant="success">Registration open</x-wsu::status-dot>`,
      vue: `<StatusDot variant="success">Registration open</StatusDot>`,
    },
    props: {
      blade: [['variant', "'neutral'", 'neutral, brand, accent, success or danger.']],
      vue: [['variant', "String, 'neutral'", 'neutral, brand, accent, success or danger.']],
    },
  },

  {
    slug: 'card',
    name: 'Card',
    title: 'Card',
    group: 'content',
    contract: 'wsu-card',
    summary: 'A bounded region of content, with an optional real heading and a footer.',
    notes: [
      'The title renders as a heading element rather than a styled paragraph, so the card contributes to the document outline and a screen reader user can move between cards with heading navigation.',
      'level exists because a card\'s correct heading level depends on where the page puts it. Guessing h2 every time produces outlines that skip levels.',
    ],
    a11y: [
      'A real heading, not a styled p (1.3.1).',
      'The card itself carries no aria-labelledby: a plain div has no implicit role, and ARIA ignores a labelling attribute on one, so it would name nothing (confirmed against a real accessibility tree). The heading carries a stable id instead, for a real landmark inside the card (a form, most often) to point at with its own aria-labelledby.',
    ],
    preview: `<div class="wsu-card" style="max-inline-size:28rem">
  <h2 class="wsu-card__title" id="c-title">Request an override</h2>
  <p class="wsu-prose">Ask the department to let you into a closed section.</p>
  <div class="wsu-card__footer">
    <button class="wsu-btn wsu-btn--primary" type="button">Submit request</button>
    <button class="wsu-btn wsu-btn--ghost" type="button">Cancel</button>
  </div>
</div>`,
    code: {
      html: `<div class="wsu-card">
  <!-- A real landmark inside the card, here a form, names itself after the
       heading. aria-labelledby on the card's own outer div would do nothing:
       a plain div has no implicit role for ARIA to attach a name to. -->
  <form aria-labelledby="override-title">
    <h2 class="wsu-card__title" id="override-title">Request an override</h2>

    <p>Ask the department to let you into a closed section.</p>

    <div class="wsu-card__footer">
      <button class="wsu-btn wsu-btn--primary" type="submit">Submit request</button>
      <button class="wsu-btn wsu-btn--ghost" type="button">Cancel</button>
    </div>
  </form>
</div>`,
      blade: `<x-wsu::card title="Request an override" :level="2">
    <p>Ask the department to let you into a closed section.</p>

    <x-slot:footer>
        <x-wsu::button variant="primary" type="submit">Submit request</x-wsu::button>
        <x-wsu::button variant="ghost">Cancel</x-wsu::button>
    </x-slot:footer>
</x-wsu::card>`,
      vue: `<Card title="Request an override" :title-level="2">
  <p>Ask the department to let you into a closed section.</p>

  <template #footer>
    <Button variant="primary" type="submit">Submit request</Button>
    <Button variant="ghost">Cancel</Button>
  </template>
</Card>`,
    },
    props: {
      blade: [['title', 'null', 'Rendered as a heading.'], ['level', '2', 'Heading level, 1 through 6.'], ['titleId', 'slug of the title', 'Used by aria-labelledby.']],
      vue: [
        ['title', "String, ''", 'Or use the title slot.'],
        ['titleLevel', 'Number, 2', 'Validated to 1 through 6.'],
        ['titleId', 'generated', 'Overrides the generated heading id a landmark inside the card can point at.'],
      ],
    },
  },

  {
    slug: 'stat',
    name: 'Stat',
    title: 'Stat',
    group: 'content',
    contract: 'wsu-stat',
    summary: 'A single figure with its label.',
    notes: [
      'Label first in the DOM, value second, so a screen reader reads "Credits enrolled, 12" rather than "12" followed by a guess. The visual order is the same. The CSS does not reverse them, because a reading order that disagrees with the visual order is a 1.3.2 failure.',
    ],
    a11y: ['Meaningful sequence (1.3.2).', 'The number is text, so it scales with the page and can be selected.'],
    preview: `<div style="display:grid;gap:1rem;grid-template-columns:repeat(auto-fit,minmax(10rem,1fr))">
  <div class="wsu-stat"><span class="wsu-stat__label">Credits enrolled</span><span class="wsu-stat__value">12</span></div>
  <div class="wsu-stat"><span class="wsu-stat__label">Credits required</span><span class="wsu-stat__value">15</span></div>
  <div class="wsu-stat"><span class="wsu-stat__label">Holds</span><span class="wsu-stat__value">1</span></div>
</div>`,
    code: {
      html: `<div class="wsu-stat">
  <span class="wsu-stat__label">Credits enrolled</span>
  <span class="wsu-stat__value">12</span>
</div>`,
      blade: `<x-wsu::stat label="Credits enrolled" value="12" />

<x-wsu::stat label="Holds" value="1" hint="Contact your advisor" />`,
      vue: `<Stat label="Credits enrolled" :value="12" />`,
    },
    props: {
      blade: [['label', 'required', 'Read first.'], ['value', 'null', 'Or use the default slot.'], ['hint', 'null', 'Small text under the value.']],
      vue: [['label', "String, ''", 'Or use the label slot.'], ['value', "String or Number, ''", 'Or use the default slot.']],
    },
  },

  {
    slug: 'table',
    name: 'DataTable',
    title: 'Table',
    group: 'content',
    contract: 'wsu-table',
    summary: 'A data table inside a scrollable, focusable region with a caption for its name.',
    notes: [
      'The wrapper carries tabindex="0" and role="region". A table wider than its column scrolls sideways, and a scrollable area that cannot be reached from the keyboard is content a keyboard user cannot read.',
      'The caption is the table\'s accessible name and aria-labelledby points at it rather than duplicating the text. A table with no caption is a wall.',
      'The page body itself must never scroll sideways at 320px. A table scrolling inside its own box is exactly what 1.4.10 permits.',
      'Sortable headers are buttons inside the th, and the th carries aria-sort. wayne-ui-theme.js binds every wsu-table__sort button on every path, static, raw PHP, Blade and Vue alike, so a hand-authored table sorts with no script of its own. It clears aria-sort from every other column before it sets the one just pressed, so exactly one column is ever marked sorted, and it rewrites the button\'s own accessible name to say what pressing it will do next, not only that it is a button.',
      'The DataTable component sorts itself instead, client-side by default and by emitting sort when manual is set, and marks its table data-wsu-sort="component" so the shared runtime leaves it alone. Binding both would sort the same click twice: the component would update aria-sort, the shared runtime would read that fresh value and invert it again, and every press after the first would run backwards.',
    ],
    a11y: [
      'role="region" with a name, and tabindex="0" so the scroller is reachable (2.1.1, 1.4.10).',
      'scope on every header cell, and a th for the row key (1.3.1).',
      'aria-sort on the sorted column, and only ever one column at a time (4.1.2).',
    ],
    preview: `<div class="wsu-table-wrap" tabindex="0" role="region" aria-labelledby="t-cap">
  <table class="wsu-table wsu-table--zebra">
    <caption id="t-cap">Available courses, Winter 2027</caption>
    <thead>
      <tr>
        <th scope="col" aria-sort="ascending"><button class="wsu-table__sort" type="button">Course
          <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-arrow-up-down"/></svg></button></th>
        <th scope="col">Title</th>
        <th scope="col">Credits</th>
        <th scope="col">Status</th>
      </tr>
    </thead>
    <tbody>
      <tr><th scope="row">CSC 2110</th><td>Computer Science I</td><td>4</td><td><span class="wsu-badge wsu-badge--success">Open</span></td></tr>
      <tr><th scope="row">MAT 2010</th><td>Calculus I</td><td>4</td><td><span class="wsu-badge wsu-badge--danger">Closed</span></td></tr>
      <tr><th scope="row">ENG 3050</th><td>Technical Communication</td><td>3</td><td><span class="wsu-badge wsu-badge--accent">Waitlist</span></td></tr>
    </tbody>
  </table>
</div>`,
    code: {
      html: `<div class="wsu-table-wrap" tabindex="0" role="region" aria-labelledby="courses-caption">
  <table class="wsu-table wsu-table--zebra">
    <caption id="courses-caption">Available courses, Winter 2027</caption>
    <thead>
      <tr>
        <th scope="col"><button class="wsu-table__sort" type="button">Course
          <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-arrow-up-down"/></svg></button></th>
        <th scope="col">Title</th>
        <th scope="col">Credits</th>
        <th scope="col">Status</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <th scope="row">CSC 2110</th>
        <td>Computer Science I</td>
        <td>4</td>
        <td><span class="wsu-badge wsu-badge--success">Open</span></td>
      </tr>
    </tbody>
  </table>
</div>`,
      blade: `<x-wsu::table caption="Available courses, Winter 2027">
    <x-slot:head>
        <tr>
            <th scope="col">Course</th>
            <th scope="col">Title</th>
            <th scope="col">Credits</th>
            <th scope="col">Status</th>
        </tr>
    </x-slot:head>

    @foreach ($courses as $course)
        <tr>
            <th scope="row">{{ $course->number }}</th>
            <td>{{ $course->title }}</td>
            <td>{{ $course->credits }}</td>
            <td><x-wsu::badge :variant="$course->badge">{{ $course->status }}</x-wsu::badge></td>
        </tr>
    @endforeach
</x-wsu::table>`,
      vue: `<DataTable
  caption="Available courses, Winter 2027"
  :columns="[
    { key: 'number', label: 'Course', sortable: true },
    { key: 'title', label: 'Title' },
    { key: 'credits', label: 'Credits', sortable: true },
    { key: 'status', label: 'Status' },
  ]"
  :rows="courses"
>
  <template #cell-status="{ value }">
    <Badge :variant="value === 'Open' ? 'success' : 'danger'">{{ value }}</Badge>
  </template>
</DataTable>`,
    },
    props: {
      blade: [
        ['caption', 'required', 'The table\'s accessible name.'],
        ['zebra', 'true', 'Alternating row shading.'],
        ['id', 'slug of the caption', 'Used to build the caption id.'],
      ],
      vue: [
        ['columns', 'Array, []', '[{ key, label, sortable, sort }]. sort is an optional comparator.'],
        ['rows', 'Array, []', 'Row objects.'],
        ['caption', "String, ''", 'Required in practice.'],
        ['rowHeader', 'Boolean, true', 'Render the first column as a row header.'],
        ['manual', 'Boolean, false', 'Sort on the server. Emits sort and renders rows as given.'],
      ],
    },
  },

  {
    slug: 'pagination',
    name: 'Pagination',
    title: 'Pagination',
    group: 'content',
    contract: 'wsu-pagination',
    summary: 'Page links, with the current page marked and the ends always reachable.',
    notes: [
      'Omit the href builder and the items render as buttons and the component emits change. An a without an href is not focusable and has no link role, so it is never the fallback.',
      'The elision is an aria-hidden span, so a screen reader hears the pages rather than an ellipsis character.',
      'Previous and Next stay in the list at both ends of the range, marked aria-disabled rather than removed. A control that vanishes the moment it is pressed leaves focus with nowhere to go but the body, and the next Tab lands past everything that followed it.',
    ],
    a11y: [
      'nav with a name (1.3.1).',
      'aria-current="page" on the current page (4.1.2).',
      'Previous and Next carry aria-label because their content is an icon, and stay present with aria-disabled at either end rather than disappearing (2.4.3, 4.1.2).',
    ],
    preview: `<nav class="wsu-pagination" aria-label="Catalog pages">
  <ul class="wsu-pagination__list">
    <li><a class="wsu-pagination__link" href="#" aria-disabled="true" aria-label="Previous page">
      <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-chevron-left"/></svg></a></li>
    <li><a class="wsu-pagination__link" href="#" aria-current="page">1</a></li>
    <li><a class="wsu-pagination__link" href="#">2</a></li>
    <li><a class="wsu-pagination__link" href="#">3</a></li>
    <li><a class="wsu-pagination__link" href="#" aria-label="Next page">
      <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-chevron-right"/></svg></a></li>
  </ul>
</nav>`,
    code: {
      html: `<nav class="wsu-pagination" aria-label="Catalog pages">
  <ul class="wsu-pagination__list">
    <li><a class="wsu-pagination__link" href="?page=1" aria-disabled="true" aria-label="Previous page">
      <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-chevron-left"/></svg></a></li>
    <li><a class="wsu-pagination__link" href="?page=1" aria-current="page">1</a></li>
    <li><a class="wsu-pagination__link" href="?page=2">2</a></li>
    <li><a class="wsu-pagination__link" href="?page=3">3</a></li>
    <li><a class="wsu-pagination__link" href="?page=2" aria-label="Next page">
      <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-chevron-right"/></svg></a></li>
  </ul>
</nav>`,
      blade: `<x-wsu::pagination :paginator="$courses" label="Catalog pages" />`,
      vue: `<Pagination
  :current="page"
  :total="lastPage"
  label="Catalog pages"
  :href="(n) => \`/catalog?page=\${n}\`"
/>`,
    },
    props: {
      blade: [['paginator', 'null', 'A Laravel paginator.'], ['links', 'null', 'Or a plain array of links.'], ['label', "'Pagination'", 'Names the nav.']],
      vue: [
        ['current / total', 'Number, 1 / 1', 'Page numbers.'],
        ['href', 'Function, null', 'Builds each href. Omit it for a JavaScript pager.'],
        ['siblings', 'Number, 1', 'Page links either side of the current page before the list elides.'],
      ],
    },
  },

  {
    slug: 'tabs',
    name: 'Tabs',
    title: 'Tabs',
    group: 'content',
    contract: 'wsu-tabs',
    summary: 'A tablist with roving tabindex, arrow-key movement and a focusable panel.',
    notes: [
      'The panel carries tabindex="0" so a keyboard user can reach content that has no focusable child of its own. Without it the panel is unreachable and unscrollable by keyboard.',
      'Automatic activation by default: arrow keys move and select together. Set manual where selecting is expensive, and then Enter or Space selects.',
      'Tabs are for switching between views of the same thing. They are not navigation, and they should not change the URL unless the application also handles the back button.',
    ],
    a11y: [
      'role="tablist" with a name, role="tab" with aria-selected and aria-controls, role="tabpanel" with aria-labelledby (4.1.2).',
      'Roving tabindex, so Tab enters and leaves the set rather than walking every tab (2.1.1).',
      'Hidden panels use the hidden attribute, so they are out of the tab order.',
    ],
    preview: `<div class="wsu-tabs" data-wsu-tabs>
  <div class="wsu-tabs__list" role="tablist" aria-label="Course sections">
    <button class="wsu-tabs__tab" type="button" role="tab" id="t1" aria-selected="true" aria-controls="p1" tabindex="0">Schedule</button>
    <button class="wsu-tabs__tab" type="button" role="tab" id="t2" aria-selected="false" aria-controls="p2" tabindex="-1">Prerequisites</button>
  </div>
  <div class="wsu-tabs__panel" role="tabpanel" id="p1" aria-labelledby="t1" tabindex="0">
    <p class="wsu-prose">Tuesday and Thursday, 10:00 to 11:15.</p>
  </div>
  <div class="wsu-tabs__panel" role="tabpanel" id="p2" aria-labelledby="t2" tabindex="0" hidden>
    <p class="wsu-prose">CSC 1100 with a grade of C or better.</p>
  </div>
</div>`,
    code: {
      html: `<div class="wsu-tabs" data-wsu-tabs>
  <div class="wsu-tabs__list" role="tablist" aria-label="Course sections">
    <button class="wsu-tabs__tab" type="button" role="tab"
            id="tab-schedule" aria-selected="true" aria-controls="panel-schedule" tabindex="0">Schedule</button>
    <button class="wsu-tabs__tab" type="button" role="tab"
            id="tab-prereq" aria-selected="false" aria-controls="panel-prereq" tabindex="-1">Prerequisites</button>
  </div>

  <div class="wsu-tabs__panel" role="tabpanel" id="panel-schedule" aria-labelledby="tab-schedule" tabindex="0">
    …
  </div>
  <div class="wsu-tabs__panel" role="tabpanel" id="panel-prereq" aria-labelledby="tab-prereq" tabindex="0" hidden>
    …
  </div>
</div>`,
      blade: `<x-wsu::tabs label="Course sections" :items="[
    ['id' => 'schedule', 'label' => 'Schedule'],
    ['id' => 'prereq', 'label' => 'Prerequisites'],
]">
    <x-slot:schedule>Tuesday and Thursday, 10:00 to 11:15.</x-slot:schedule>
    <x-slot:prereq>CSC 1100 with a grade of C or better.</x-slot:prereq>
</x-wsu::tabs>`,
      vue: `<Tabs
  v-model="active"
  label="Course sections"
  :tabs="[
    { id: 'schedule', label: 'Schedule' },
    { id: 'prereq', label: 'Prerequisites' },
  ]"
>
  <template #schedule>Tuesday and Thursday, 10:00 to 11:15.</template>
  <template #prereq>CSC 1100 with a grade of C or better.</template>
</Tabs>`,
    },
    props: {
      blade: [['items', '[]', '[{ id, label }]. Each id becomes a slot name.'], ['label', "'Sections'", 'Names the tablist.'], ['js', 'false', 'Progressive enhancement off by default.']],
      vue: [
        ['tabs', 'Array, []', '[{ id, label }].'],
        ['modelValue', "String, ''", 'Selected tab id.'],
        ['label', "String, 'Sections'", 'Names the tablist.'],
        ['manual', 'Boolean, false', 'Focus moves without selecting. Enter or Space selects.'],
      ],
    },
  },

  {
    slug: 'carousel',
    name: 'Carousel',
    title: 'Carousel',
    group: 'content',
    contract: 'wsu-carousel',
    summary: 'A set of slides, moved between with Previous, Next or a row of dots. Never advances on its own.',
    notes: [
      'The dots are Tabs under a different name: role="tablist", a roving tabindex, and the same Left/Right/Home/End movement (2.1.1). Previous and Next move the same selection a dot does, through the same selectTab() the tab set uses in packages/css/src/theme.js, so an arrow key on a dot and a press of Next can never disagree about which slide is current.',
      'No autoplay, and therefore no pause control. WCAG 2.2.2 requires a way to stop content that moves without being asked; a carousel that only moves because someone pressed Previous, Next or a dot never triggers that. TextRotate is the component for content that should rotate unattended, and it carries the pause control that decision requires.',
      'Public template only, and that absence is a decision rather than an oversight: a promotional carousel is for someone with no task open yet, which describes a prospective or browsing student on the public catalog and not someone already partway through registering for a course.',
    ],
    a11y: [
      'role="tablist" with a name, role="tab" with aria-selected and aria-controls, role="tabpanel" with aria-labelledby (4.1.2), the same pairing Tabs uses.',
      'aria-roledescription="carousel" and "slide" announce this as a carousel rather than a generic tab set, without changing the underlying role or its keyboard contract.',
      'Roving tabindex on the dots, so Tab enters and leaves the set rather than walking every dot (2.1.1).',
      'Nothing here moves without being asked, so WCAG 2.2.2 does not apply and there is no pause control to omit by mistake.',
    ],
    preview: `<div class="wsu-carousel" data-wsu-carousel role="region" aria-roledescription="carousel" aria-label="Campus highlights">
  <div class="wsu-carousel__slides">
    <div class="wsu-carousel__slide" role="tabpanel" aria-roledescription="slide" id="carousel-preview-1" aria-labelledby="carousel-preview-tab-1" tabindex="0">
      <p class="wsu-prose"><strong>Apply for financial aid.</strong> The priority deadline for Fall 2027 is March 1.</p>
    </div>
    <div class="wsu-carousel__slide" role="tabpanel" aria-roledescription="slide" id="carousel-preview-2" aria-labelledby="carousel-preview-tab-2" tabindex="0" hidden>
      <p class="wsu-prose"><strong>Extended advising hours.</strong> Advising is open until 7 PM on Tuesdays this month.</p>
    </div>
  </div>
  <div class="wsu-carousel__controls">
    <button type="button" class="wsu-carousel__prev" aria-label="Previous slide">
      <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-chevron-left"/></svg>
    </button>
    <div class="wsu-carousel__dots" role="tablist" aria-label="Slides in Campus highlights">
      <button class="wsu-carousel__tab" type="button" role="tab" id="carousel-preview-tab-1" aria-controls="carousel-preview-1" aria-selected="true" tabindex="0">
        <span class="wsu-sr-only">Slide 1: Apply for financial aid</span>
      </button>
      <button class="wsu-carousel__tab" type="button" role="tab" id="carousel-preview-tab-2" aria-controls="carousel-preview-2" aria-selected="false" tabindex="-1">
        <span class="wsu-sr-only">Slide 2: Extended advising hours</span>
      </button>
    </div>
    <button type="button" class="wsu-carousel__next" aria-label="Next slide">
      <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-chevron-right"/></svg>
    </button>
  </div>
</div>`,
    code: {
      html: `<div class="wsu-carousel" data-wsu-carousel role="region" aria-roledescription="carousel" aria-label="Campus highlights">
  <div class="wsu-carousel__slides">
    <div class="wsu-carousel__slide" role="tabpanel" aria-roledescription="slide"
         id="highlight-panel-1" aria-labelledby="highlight-tab-1" tabindex="0">
      …
    </div>
    <div class="wsu-carousel__slide" role="tabpanel" aria-roledescription="slide"
         id="highlight-panel-2" aria-labelledby="highlight-tab-2" tabindex="0" hidden>
      …
    </div>
  </div>

  <div class="wsu-carousel__controls">
    <button type="button" class="wsu-carousel__prev" aria-label="Previous slide">…</button>

    <div class="wsu-carousel__dots" role="tablist" aria-label="Slides in Campus highlights">
      <button class="wsu-carousel__tab" type="button" role="tab"
              id="highlight-tab-1" aria-controls="highlight-panel-1" aria-selected="true" tabindex="0">
        <span class="wsu-sr-only">Slide 1: Apply for financial aid</span>
      </button>
      <button class="wsu-carousel__tab" type="button" role="tab"
              id="highlight-tab-2" aria-controls="highlight-panel-2" aria-selected="false" tabindex="-1">
        <span class="wsu-sr-only">Slide 2: Extended advising hours</span>
      </button>
    </div>

    <button type="button" class="wsu-carousel__next" aria-label="Next slide">…</button>
  </div>
</div>`,
      blade: `<x-wsu::carousel label="Campus highlights" :slides="[
    ['id' => 'aid', 'label' => 'Apply for financial aid'],
    ['id' => 'advising', 'label' => 'Extended advising hours'],
]">
    <x-slot:aid>The priority deadline for Fall 2027 is March 1.</x-slot:aid>
    <x-slot:advising>Advising is open until 7 PM on Tuesdays this month.</x-slot:advising>
</x-wsu::carousel>`,
      vue: `<Carousel
  v-model="highlight"
  label="Campus highlights"
  :slides="[
    { id: 'aid', label: 'Apply for financial aid' },
    { id: 'advising', label: 'Extended advising hours' },
  ]"
>
  <template #aid>The priority deadline for Fall 2027 is March 1.</template>
  <template #advising>Advising is open until 7 PM on Tuesdays this month.</template>
</Carousel>`,
    },
    props: {
      blade: [
        ['slides', '[]', '[{ id, label }]. Each id becomes a slot name.'],
        ['label', 'required', 'Throws if omitted, or the region announces no name.'],
      ],
      vue: [
        ['slides', 'Array, []', '[{ id, label }].'],
        ['modelValue', "String, ''", 'Selected slide id.'],
        ['label', 'String, required', 'Names the carousel region.'],
      ],
    },
  },

  {
    slug: 'accordion',
    name: 'Accordion',
    title: 'Accordion',
    group: 'content',
    contract: 'wsu-accordion',
    summary: 'A stack of disclosures, each a native <details> and <summary>, so a reader opens only the ones they need.',
    notes: [
      '<details> and <summary> already carry the whole pattern: the browser maintains the open state and exposes summary as a button with an expanded state derived from [open]. Nothing here needs script or a data-wsu-* hook, unlike Tabs, which has to implement the APG pattern itself because no element gives it that for free.',
      'Uncontrolled by design. The open flag on an item only sets its initial state, the same as the native attribute would. Reading the state back into a v-model would mean re-rendering the element the browser itself just toggled, racing the one thing already working correctly.',
      "Panel content comes from a slot named after each item's id, not from a prop, so the Blade and Vue versions can hold arbitrary markup rather than a string.",
    ],
    a11y: [
      'summary already has button semantics and its own accessible name, so there is nothing left for 4.1.2 to add.',
      "[open] drives the chevron and the browser's own expanded state together, so the two cannot disagree.",
    ],
    preview: `<div class="wsu-accordion">
  <details class="wsu-accordion__item" open>
    <summary class="wsu-accordion__summary">
      Why do I have an advising hold?
      <svg class="wsu-icon wsu-accordion__icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-chevron-down"/></svg>
    </summary>
    <div class="wsu-accordion__panel">
      <p class="wsu-prose">A hold is placed automatically once you register for more than 12 credits, so an advisor can confirm the load before it is billed.</p>
    </div>
  </details>
  <details class="wsu-accordion__item">
    <summary class="wsu-accordion__summary">
      Can I register for a closed section?
      <svg class="wsu-icon wsu-accordion__icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-chevron-down"/></svg>
    </summary>
    <div class="wsu-accordion__panel">
      <p class="wsu-prose">Only with an override from the department offering it.</p>
    </div>
  </details>
</div>`,
    code: {
      html: `<div class="wsu-accordion">
  <details class="wsu-accordion__item" open>
    <summary class="wsu-accordion__summary">
      Why do I have an advising hold?
      <svg class="wsu-icon wsu-accordion__icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-chevron-down"/></svg>
    </summary>
    <div class="wsu-accordion__panel">
      <p>A hold is placed automatically once you register for more than 12 credits, so an advisor can confirm the load before it is billed.</p>
    </div>
  </details>

  <details class="wsu-accordion__item">
    <summary class="wsu-accordion__summary">
      Can I register for a closed section?
      <svg class="wsu-icon wsu-accordion__icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-chevron-down"/></svg>
    </summary>
    <div class="wsu-accordion__panel">
      <p>Only with an override from the department offering it.</p>
    </div>
  </details>
</div>`,
      blade: `<x-wsu::accordion :items="[
    ['id' => 'hold', 'summary' => 'Why do I have an advising hold?', 'open' => true],
    ['id' => 'closed', 'summary' => 'Can I register for a closed section?'],
]">
    <x-slot:hold>
        <p>A hold is placed automatically once you register for more than 12 credits, so an advisor can confirm the load before it is billed.</p>
    </x-slot:hold>
    <x-slot:closed>
        <p>Only with an override from the department offering it.</p>
    </x-slot:closed>
</x-wsu::accordion>`,
      vue: `<Accordion :items="[
  { id: 'hold', summary: 'Why do I have an advising hold?', open: true },
  { id: 'closed', summary: 'Can I register for a closed section?' },
]">
  <template #hold>
    <p>A hold is placed automatically once you register for more than 12 credits, so an advisor can confirm the load before it is billed.</p>
  </template>
  <template #closed>
    <p>Only with an override from the department offering it.</p>
  </template>
</Accordion>`,
    },
    props: {
      blade: [['items', '[]', '[{ id, summary, open }]. Panel content comes from a slot named after each id.']],
      vue: [['items', 'Array, []', '[{ id, summary, open }]. Panel content comes from a slot named after each id.']],
    },
  },

  {
    slug: 'avatar',
    name: 'Avatar',
    title: 'Avatar',
    group: 'content',
    contract: 'wsu-avatar',
    summary: 'A person, as a photo or as initials. Always named, because an avatar identifies someone.',
    notes: [
      'name is required on every path. Vue validates it as a required prop; Blade and the standalone function throw rather than render an avatar for nobody, the same pattern Loading and Progress use for their own required label (1.1.1).',
      'A photo carries the name in its alt attribute. Initials carry it in aria-label on the avatar itself, because two capital letters read aloud as two letters are not the name they stand for.',
      'Only the first two words of the name become initials, so a long name still produces something a screen reader can announce in one breath.',
    ],
    a11y: [
      'A photo avatar is a named image (1.1.1).',
      'An initials avatar carries role="img" and aria-label, so the letters are announced as the name behind them rather than read as two letters (1.1.1).',
    ],
    preview: `<div style="display:flex;gap:1rem;align-items:center">
  <span class="wsu-avatar wsu-avatar--sm" role="img" aria-label="Pat Nguyen">PN</span>
  <span class="wsu-avatar" role="img" aria-label="Jane Rivera">JR</span>
  <span class="wsu-avatar wsu-avatar--lg" role="img" aria-label="Sam Okafor">SO</span>
</div>`,
    code: {
      html: `<!-- Initials: no photo on file -->
<span class="wsu-avatar wsu-avatar--sm" role="img" aria-label="Pat Nguyen">PN</span>

<!-- Photo: the name is the alt text -->
<span class="wsu-avatar">
  <img class="wsu-avatar__image" src="/photos/rivera.jpg" alt="Jane Rivera">
</span>`,
      blade: `<x-wsu::avatar name="Pat Nguyen" size="sm" />

<x-wsu::avatar name="Jane Rivera" src="/photos/rivera.jpg" />`,
      vue: `<Avatar name="Pat Nguyen" size="sm" />

<Avatar name="Jane Rivera" src="/photos/rivera.jpg" />`,
    },
    props: {
      blade: [
        ['name', 'required', 'Throws if omitted, or the avatar identifies nobody (WCAG 1.1.1).'],
        ['src', 'null', 'Photo url. Falls back to initials.'],
        ['size', "'md'", 'sm, md or lg.'],
      ],
      vue: [
        ['name', 'String, required', 'Read aloud from aria-label when there is no photo.'],
        ['src', "String, ''", 'Photo url. Falls back to initials.'],
        ['size', "String, 'md'", 'sm, md or lg.'],
      ],
    },
  },

  {
    slug: 'chat',
    name: 'Chat',
    title: 'Chat',
    group: 'content',
    contract: 'wsu-chat',
    summary: 'A conversation, read in the order it happened.',
    notes: [
      'An <ol> rather than a stack of divs, for the same reason Timeline is one: the sequence is the information (1.3.2). aria-live="polite" marks it as a region that grows, so an application that pushes a new message onto items gets it read out without moving focus, while a transcript that is only ever rendered once announces nothing extra, because a live region only speaks to changes made after it exists.',
      "The live region sits on the list itself rather than on a wrapping role=\"log\", because a non-list role on the ol would leave its own li children with no list to belong to.",
      'Which side a bubble sits on is a visual convenience, not the only way to tell who is speaking. The name is always real text in the header, sent or received alike (1.4.1).',
      'This is on the internal template only. The example is a student asking their advisor about a hold, and an advisor relationship is exactly the thing the anonymous public catalog page does not have: nobody has signed in on it, and there is no one for a message to be from.',
    ],
    a11y: [
      'aria-live="polite" on the list, so new messages are announced without moving focus (4.1.3).',
      'The name is text in the header regardless of which side the bubble is on (1.4.1).',
      'Each avatar is a real Avatar, named the same way it is everywhere else (1.1.1).',
    ],
    preview: `<ol class="wsu-chat" aria-live="polite" aria-label="Conversation with your advisor">
  <li class="wsu-chat__message">
    <span class="wsu-chat__avatar"><span class="wsu-avatar wsu-avatar--sm" role="img" aria-label="Pat Nguyen">PN</span></span>
    <div class="wsu-chat__content">
      <div class="wsu-chat__header">
        <span class="wsu-chat__name">Pat Nguyen</span>
        <time class="wsu-chat__time" datetime="2026-11-02T09:14">9:14 AM</time>
      </div>
      <p class="wsu-chat__bubble">Your advising hold clears once you're under 12 credits or I approve the overload. Which did you want to do?</p>
    </div>
  </li>
  <li class="wsu-chat__message wsu-chat__message--sent">
    <span class="wsu-chat__avatar"><span class="wsu-avatar wsu-avatar--sm" role="img" aria-label="You">EE</span></span>
    <div class="wsu-chat__content">
      <div class="wsu-chat__header">
        <span class="wsu-chat__name">You</span>
        <time class="wsu-chat__time" datetime="2026-11-02T09:20">9:20 AM</time>
      </div>
      <p class="wsu-chat__bubble">Please approve the overload, I need CSC 2110 this term.</p>
      <span class="wsu-chat__status">Delivered</span>
    </div>
  </li>
</ol>`,
    code: {
      html: `<ol class="wsu-chat" aria-live="polite" aria-label="Conversation with your advisor">
  <li class="wsu-chat__message">
    <span class="wsu-chat__avatar">
      <span class="wsu-avatar wsu-avatar--sm" role="img" aria-label="Pat Nguyen">PN</span>
    </span>
    <div class="wsu-chat__content">
      <div class="wsu-chat__header">
        <span class="wsu-chat__name">Pat Nguyen</span>
        <time class="wsu-chat__time" datetime="2026-11-02T09:14">9:14 AM</time>
      </div>
      <p class="wsu-chat__bubble">Your advising hold clears once you're under 12 credits or I approve the overload.</p>
    </div>
  </li>

  <li class="wsu-chat__message wsu-chat__message--sent">
    <span class="wsu-chat__avatar">
      <span class="wsu-avatar wsu-avatar--sm" role="img" aria-label="You">EE</span>
    </span>
    <div class="wsu-chat__content">
      <div class="wsu-chat__header">
        <span class="wsu-chat__name">You</span>
        <time class="wsu-chat__time" datetime="2026-11-02T09:20">9:20 AM</time>
      </div>
      <p class="wsu-chat__bubble">Please approve the overload, I need CSC 2110 this term.</p>
      <span class="wsu-chat__status">Delivered</span>
    </div>
  </li>
</ol>`,
      blade: `<x-wsu::chat label="Conversation with your advisor" :items="[
    [
        'from' => 'received', 'name' => 'Pat Nguyen', 'time' => '9:14 AM', 'datetime' => '2026-11-02T09:14',
        'message' => 'Your advising hold clears once you are under 12 credits or I approve the overload.',
    ],
    [
        'from' => 'sent', 'name' => 'You', 'time' => '9:20 AM', 'datetime' => '2026-11-02T09:20',
        'message' => 'Please approve the overload, I need CSC 2110 this term.', 'status' => 'Delivered',
    ],
]" />`,
      vue: `<Chat
  label="Conversation with your advisor"
  :items="[
    {
      from: 'received', name: 'Pat Nguyen', time: '9:14 AM', datetime: '2026-11-02T09:14',
      message: 'Your advising hold clears once you are under 12 credits or I approve the overload.',
    },
    {
      from: 'sent', name: 'You', time: '9:20 AM', datetime: '2026-11-02T09:20',
      message: 'Please approve the overload, I need CSC 2110 this term.', status: 'Delivered',
    },
  ]"
/>`,
    },
    props: {
      blade: [
        ['items', '[]', '[{ from, name, avatar, time, datetime, message, status }]. from is sent or received.'],
        ['label', "'Conversation'", 'Names the log for screen reader users.'],
      ],
      vue: [
        ['items', 'Array, []', '[{ from, name, avatar, time, datetime, message, status }]. from is sent or received.'],
        ['label', "String, 'Conversation'", 'Names the log for screen reader users.'],
      ],
    },
  },

  {
    slug: 'code-block',
    name: 'CodeBlock',
    title: 'Code block',
    group: 'content',
    contract: 'wsu-codeblock',
    summary: 'A block of code with a button that copies it.',
    notes: [
      'The copy button carries no script of its own. data-wsu-codeblock and data-wsu-codeblock-copy are read by the shared runtime in @waynestate/wayne-ui-css/theme, the same module the static, raw PHP and Blade paths load directly, so the clipboard behavior is one implementation rather than four. On the Vue path that runtime is wired up by useChromeRuntime, which AppShell calls, so a CodeBlock rendered outside an AppShell has a copy button that never copies anything.',
      'The three outcomes, idle, copied and failed, are real elements in the markup, shown and hidden with the hidden attribute rather than written in by script, so a reader inspecting the DOM sees the same state a screen reader is told about. A separate role="status" carries the announcement, because a button whose own visible text changes while it already has focus is not guaranteed to be re-announced.',
      "pre carries tabindex=\"0\" and role=\"region\", the same pairing the table's scroll wrapper uses. A line of code longer than the box scrolls horizontally, and a scrollable region with nothing else focusable inside it is otherwise unreachable by keyboard.",
    ],
    a11y: [
      "The copy button's visible label changes, but the announcement rides on a separate role=\"status\" region rather than depending on the button being re-announced (4.1.3).",
      'pre is a focusable, named region, so its horizontal scroll is reachable by keyboard (1.4.10, 2.1.1).',
      'The failed state names the manual shortcut instead of leaving a reader stuck when the clipboard API is unavailable.',
    ],
    preview: `<div class="wsu-codeblock" data-wsu-codeblock data-wsu-codeblock-label="calendar subscription link">
  <div class="wsu-codeblock__head">
    <span class="wsu-codeblock__lang">webcal</span>
    <button class="wsu-btn wsu-btn--outline wsu-btn--sm wsu-codeblock__copy" type="button" data-wsu-codeblock-copy>
      <span class="wsu-codeblock__copy-state" data-wsu-codeblock-state="idle">
        <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-copy"/></svg>
        Copy
      </span>
      <span class="wsu-codeblock__copy-state" data-wsu-codeblock-state="copied" hidden>
        <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-check"/></svg>
        Copied
      </span>
      <span class="wsu-codeblock__copy-state" data-wsu-codeblock-state="failed" hidden>
        <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-circle-alert"/></svg>
        Press Control or Command C
      </span>
      <span class="wsu-sr-only">the calendar subscription link</span>
    </button>
  </div>
  <p class="wsu-codeblock__status wsu-sr-only" role="status" data-wsu-codeblock-status></p>
  <pre class="wsu-codeblock__pre" tabindex="0" role="region" aria-label="calendar subscription link"><code class="wsu-codeblock__code">webcal://calendar.wayne.edu/registration/ee6515.ics</code></pre>
</div>`,
    code: {
      html: `<div class="wsu-codeblock" data-wsu-codeblock data-wsu-codeblock-label="calendar subscription link">
  <div class="wsu-codeblock__head">
    <span class="wsu-codeblock__lang">webcal</span>
    <button class="wsu-btn wsu-btn--outline wsu-btn--sm wsu-codeblock__copy" type="button" data-wsu-codeblock-copy>
      <span class="wsu-codeblock__copy-state" data-wsu-codeblock-state="idle">
        <svg class="wsu-icon" aria-hidden="true"><use href="assets/wayne-ui/icons.svg#wsu-copy"/></svg>
        Copy
      </span>
      <span class="wsu-codeblock__copy-state" data-wsu-codeblock-state="copied" hidden>
        <svg class="wsu-icon" aria-hidden="true"><use href="assets/wayne-ui/icons.svg#wsu-check"/></svg>
        Copied
      </span>
      <span class="wsu-codeblock__copy-state" data-wsu-codeblock-state="failed" hidden>
        <svg class="wsu-icon" aria-hidden="true"><use href="assets/wayne-ui/icons.svg#wsu-circle-alert"/></svg>
        Press Control or Command C
      </span>
      <span class="wsu-sr-only">the calendar subscription link</span>
    </button>
  </div>

  <p class="wsu-codeblock__status wsu-sr-only" role="status" data-wsu-codeblock-status></p>

  <pre class="wsu-codeblock__pre" tabindex="0" role="region" aria-label="calendar subscription link"><code class="wsu-codeblock__code">webcal://calendar.wayne.edu/registration/ee6515.ics</code></pre>
</div>`,
      blade: `<x-wsu::code-block
    lang="webcal"
    label="calendar subscription link"
    code="webcal://calendar.wayne.edu/registration/ee6515.ics" />`,
      vue: `<!-- Needs an AppShell ancestor: it calls useChromeRuntime, which is what
     wires the copy button up. -->
<CodeBlock
  lang="webcal"
  label="calendar subscription link"
  code="webcal://calendar.wayne.edu/registration/ee6515.ics"
/>`,
    },
    props: {
      blade: [
        ['code', 'required', 'The literal text. Also what renders inside code.'],
        ['lang', "''", 'Shown above the code. Omit when there is none worth naming.'],
        ['label', "'code'", 'The noun the button and its announcement use.'],
      ],
      vue: [
        ['code', 'String, required', 'The literal text. Also what renders inside code.'],
        ['lang', "String, ''", 'Shown above the code. Omit when there is none worth naming.'],
        ['label', "String, 'code'", 'The noun the button and its announcement use.'],
      ],
    },
  },

  {
    slug: 'browser',
    name: 'Browser',
    title: 'Browser',
    group: 'content',
    contract: 'wsu-browser',
    summary: 'A browser window around whatever the slot holds: a page, a screenshot, a live embed.',
    notes: [
      'This is chrome around someone else\'s content, the same relationship a Card has to what it wraps. It does not constrain the slot: a full-bleed screenshot and a padded paragraph are both reasonable things to put inside it, so nothing here adds its own padding. The content area does center a caller\'s own capped-width text by default (the same default Phone\'s screen already uses), which costs a full-bleed screenshot nothing: something already given its own width fills the area before centering is asked to do anything.',
      'The whole toolbar is aria-hidden. A real browser toolbar names something, a site, a security state; this one only draws the shape of one, and the address text is illustration rather than a place anybody is going. Hiding it costs nothing, because the slot content is what a reader came for and is never touched by this.',
      '`bordered` swaps the frame\'s own edge for a single accent color, border.brand, proven at 3:1 (WCAG 1.4.11) against the page in both themes. `variant` recolors the toolbar strip only, its fill and its dots, never the content slot: this component cannot see the foreground color of a caller\'s own markup, so it never paints a background behind text it does not control. Both are the fixed set drawn from the semantic layer that wsu-badge and wsu-alert already use (brand, accent, success, danger), each already proven at 7:1 against its own text in both themes, rather than a free color a caller could pair with the wrong foreground.',
    ],
    a11y: [
      'The toolbar, dots and address text carry no information of their own and are aria-hidden as a group (1.1.1: nothing to alt, nothing to hide selectively).',
      'The slot content is a plain child of the frame, not wrapped in anything that would remove it from the accessibility tree, so whatever the caller puts inside stays exactly as reachable as it would be anywhere else on the page.',
    ],
    preview: `<div class="wsu-browser" style="max-inline-size:26rem">
  <div class="wsu-browser__bar" aria-hidden="true">
    <span class="wsu-browser__dots"></span>
    <span class="wsu-browser__url">reg.wayne.edu/schedule/share/9f2a1c</span>
  </div>
  <div class="wsu-browser__content">
    <div style="inline-size:100%;box-sizing:border-box;padding:var(--wsu-space-6) var(--wsu-space-4)">
      <p style="margin:0 0 var(--wsu-space-3);font-weight:var(--wsu-font-weight-bold);font-size:var(--wsu-font-size-lg)">Winter 2027 registration</p>
      <p class="wsu-prose" style="margin:0 0 var(--wsu-space-3)">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
      <p class="wsu-prose">Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>
    </div>
  </div>
</div>
<div class="wsu-browser wsu-browser--bordered wsu-browser--brand" style="max-inline-size:26rem;margin-block-start:var(--wsu-space-4)">
  <div class="wsu-browser__bar" aria-hidden="true">
    <span class="wsu-browser__dots"></span>
    <span class="wsu-browser__url">reg.wayne.edu/schedule/share/9f2a1c</span>
  </div>
  <div class="wsu-browser__content">
    <p class="wsu-prose" style="padding:var(--wsu-space-6) var(--wsu-space-4);text-align:center">bordered and brand</p>
  </div>
</div>`,
    code: {
      html: `<div class="wsu-browser" style="max-inline-size:26rem">
  <div class="wsu-browser__bar" aria-hidden="true">
    <span class="wsu-browser__dots"></span>
    <span class="wsu-browser__url">reg.wayne.edu/schedule/share/9f2a1c</span>
  </div>
  <div class="wsu-browser__content">
    <div style="inline-size:100%;box-sizing:border-box;padding:var(--wsu-space-6) var(--wsu-space-4)">
      <p style="margin:0 0 var(--wsu-space-3);font-weight:var(--wsu-font-weight-bold);font-size:var(--wsu-font-size-lg)">Winter 2027 registration</p>
      <p class="wsu-prose" style="margin:0 0 var(--wsu-space-3)">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
      <p class="wsu-prose">Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>
    </div>
  </div>
</div>`,
      blade: `<x-wsu::browser url="reg.wayne.edu/schedule/share/9f2a1c">
    <div style="inline-size:100%;box-sizing:border-box;padding:var(--wsu-space-6) var(--wsu-space-4)">
        <p style="margin:0 0 var(--wsu-space-3);font-weight:var(--wsu-font-weight-bold);font-size:var(--wsu-font-size-lg)">Winter 2027 registration</p>
        <p class="wsu-prose" style="margin:0 0 var(--wsu-space-3)">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
        <p class="wsu-prose">Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>
    </div>
</x-wsu::browser>

<x-wsu::browser url="reg.wayne.edu/schedule/share/9f2a1c" bordered variant="brand">
    <p class="wsu-prose" style="padding:var(--wsu-space-6) var(--wsu-space-4);text-align:center">bordered and brand</p>
</x-wsu::browser>`,
      vue: `<Browser url="reg.wayne.edu/schedule/share/9f2a1c">
  <div style="inline-size: 100%; box-sizing: border-box; padding: var(--wsu-space-6) var(--wsu-space-4)">
    <p style="margin: 0 0 var(--wsu-space-3); font-weight: var(--wsu-font-weight-bold); font-size: var(--wsu-font-size-lg)">Winter 2027 registration</p>
    <p class="wsu-prose" style="margin: 0 0 var(--wsu-space-3)">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
    <p class="wsu-prose">Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>
  </div>
</Browser>

<Browser url="reg.wayne.edu/schedule/share/9f2a1c" bordered variant="brand">
  <p class="wsu-prose" style="padding: var(--wsu-space-6) var(--wsu-space-4); text-align: center">bordered and brand</p>
</Browser>`,
    },
    props: {
      blade: [
        ['url', "''", 'Decorative address bar text. Omit for a bare bar.'],
        ['bordered', 'false', "Swaps the frame's own edge for the accent border color."],
        ['variant', "''", "'' | 'brand' | 'accent' | 'success' | 'danger'. Recolors the toolbar strip only, never the content slot."],
      ],
      vue: [
        ['url', "String, ''", 'Decorative address bar text. Omit for a bare bar.'],
        ['bordered', 'Boolean, false', "Swaps the frame's own edge for the accent border color."],
        ['variant', "String, ''", "'' | 'brand' | 'accent' | 'success' | 'danger'. Recolors the toolbar strip only, never the content slot."],
      ],
    },
  },

  {
    slug: 'window',
    name: 'Window',
    title: 'Window',
    group: 'content',
    contract: 'wsu-window',
    summary: 'A generic window frame around whatever the slot holds.',
    notes: [
      'The dots are decoration for the same reason a Browser\'s toolbar is, and carry aria-hidden. The title is the exception: unlike an address bar, a window\'s title can genuinely say what is inside, a filename, a session name, so it renders as real, visible text and stays in reading order rather than being hidden with the dots beside it.',
      'Give it a title when the window is showing something with a name of its own. Leave it off for a bare frame, the same decision Browser makes about its address bar.',
      'Unlike Browser, this frame has no toolbar strip: a browser has a filled, bordered bar because a real one does, and a plain window is not a browser. The dots and the title sit directly on the frame\'s own background instead, with padding around them rather than a second surface under them, and the border that used to sit under the bar now sits above the content, which is what still reads as chrome above a body without needing a strip to draw it with.',
      'The example below is a small application, not a caption, on purpose: a heading, a checklist with one item already done, and a way to add another, built from Checkbox, Input and Button rather than hand-rolled markup, so it doubles as a composition example. Its own layout (the grid the checklist sits in, the spacing around the button) is on its own elements, never on a wsu- class, the boundary ADR-0012 draws.',
      '`bordered` swaps the frame\'s own edge for a single accent color, border.brand, proven at 3:1 (WCAG 1.4.11) against the page in both themes. `variant` recolors the toolbar strip only, its fill, its dots and its title text: never the content slot, which is a caller\'s own markup this component cannot see the foreground color of. Both are the fixed set drawn from the semantic layer that wsu-badge and wsu-alert already use (brand, accent, success, danger), each already proven at 7:1 against its own text in both themes.',
    ],
    a11y: [
      'The dots are aria-hidden; the title, when given, is not, so a screen reader user reaches it in the same order a sighted reader sees it (1.3.1).',
      'Track the title in the markup contract rather than only the frame: a path that dropped it would still look like a window and would have quietly stopped saying what the window is.',
    ],
    preview: `<div class="wsu-window" style="max-inline-size:26rem">
  <div class="wsu-window__bar">
    <span class="wsu-window__dots" aria-hidden="true"></span>
    <span class="wsu-window__title">Exam prep</span>
  </div>
  <div class="wsu-window__content">
    <div style="inline-size:100%;box-sizing:border-box;padding:var(--wsu-space-6) var(--wsu-space-4)">
      <p style="margin:0 0 var(--wsu-space-3);font-weight:var(--wsu-font-weight-bold)">Before the exam</p>
      <div style="display:grid;gap:var(--wsu-space-1);margin-block-end:var(--wsu-space-3)">
        <label class="wsu-checkbox">
          <input type="checkbox" id="wd-task-1" name="task-1" checked>
          <span>Review lecture notes</span>
        </label>
        <label class="wsu-checkbox">
          <input type="checkbox" id="wd-task-2" name="task-2">
          <span>Print the formula sheet</span>
        </label>
        <label class="wsu-checkbox">
          <input type="checkbox" id="wd-task-3" name="task-3">
          <span>Confirm the room number</span>
        </label>
      </div>
      <div class="wsu-field">
        <label class="wsu-field__label" for="wd-new-task">New task</label>
        <input class="wsu-input" id="wd-new-task" name="new-task" placeholder="Add a task">
      </div>
      <button class="wsu-btn wsu-btn--primary wsu-btn--sm" type="button" style="margin-block-start:var(--wsu-space-2)">Add task</button>
    </div>
  </div>
</div>
<div class="wsu-window wsu-window--bordered wsu-window--accent" style="max-inline-size:26rem;margin-block-start:var(--wsu-space-4)">
  <div class="wsu-window__bar">
    <span class="wsu-window__dots" aria-hidden="true"></span>
    <span class="wsu-window__title">bordered and accent</span>
  </div>
  <div class="wsu-window__content">
    <p class="wsu-prose" style="padding:var(--wsu-space-6) var(--wsu-space-4);text-align:center">Content stays exactly as legible either way.</p>
  </div>
</div>`,
    code: {
      html: `<div class="wsu-window" style="max-inline-size:26rem">
  <div class="wsu-window__bar">
    <span class="wsu-window__dots" aria-hidden="true"></span>
    <span class="wsu-window__title">Exam prep</span>
  </div>
  <div class="wsu-window__content">
    <div style="inline-size:100%;box-sizing:border-box;padding:var(--wsu-space-6) var(--wsu-space-4)">
      <p style="margin:0 0 var(--wsu-space-3);font-weight:var(--wsu-font-weight-bold)">Before the exam</p>
      <div style="display:grid;gap:var(--wsu-space-1);margin-block-end:var(--wsu-space-3)">
        <label class="wsu-checkbox">
          <input type="checkbox" id="wd-task-1" name="task-1" checked>
          <span>Review lecture notes</span>
        </label>
        <label class="wsu-checkbox">
          <input type="checkbox" id="wd-task-2" name="task-2">
          <span>Print the formula sheet</span>
        </label>
        <label class="wsu-checkbox">
          <input type="checkbox" id="wd-task-3" name="task-3">
          <span>Confirm the room number</span>
        </label>
      </div>
      <div class="wsu-field">
        <label class="wsu-field__label" for="wd-new-task">New task</label>
        <input class="wsu-input" id="wd-new-task" name="new-task" placeholder="Add a task">
      </div>
      <button class="wsu-btn wsu-btn--primary wsu-btn--sm" type="button" style="margin-block-start:var(--wsu-space-2)">Add task</button>
    </div>
  </div>
</div>`,
      blade: `<x-wsu::window title="Exam prep">
    <div style="inline-size:100%;box-sizing:border-box;padding:var(--wsu-space-6) var(--wsu-space-4)">
        <p style="margin:0 0 var(--wsu-space-3);font-weight:var(--wsu-font-weight-bold)">Before the exam</p>
        <div style="display:grid;gap:var(--wsu-space-1);margin-block-end:var(--wsu-space-3)">
            <x-wsu::form.checkbox name="task-1" label="Review lecture notes" checked />
            <x-wsu::form.checkbox name="task-2" label="Print the formula sheet" />
            <x-wsu::form.checkbox name="task-3" label="Confirm the room number" />
        </div>
        <x-wsu::form.input name="new-task" label="New task" placeholder="Add a task" />
        <x-wsu::button variant="primary" size="sm" style="margin-block-start:var(--wsu-space-2)">Add task</x-wsu::button>
    </div>
</x-wsu::window>

<x-wsu::window title="bordered and accent" bordered variant="accent">
    <p class="wsu-prose" style="padding:var(--wsu-space-6) var(--wsu-space-4);text-align:center">Content stays exactly as legible either way.</p>
</x-wsu::window>`,
      vue: `<Window title="Exam prep">
  <div style="inline-size: 100%; box-sizing: border-box; padding: var(--wsu-space-6) var(--wsu-space-4)">
    <p style="margin: 0 0 var(--wsu-space-3); font-weight: var(--wsu-font-weight-bold)">Before the exam</p>
    <div style="display: grid; gap: var(--wsu-space-1); margin-block-end: var(--wsu-space-3)">
      <Checkbox id="wd-task-1" name="task-1" label="Review lecture notes" :model-value="true" />
      <Checkbox id="wd-task-2" name="task-2" label="Print the formula sheet" />
      <Checkbox id="wd-task-3" name="task-3" label="Confirm the room number" />
    </div>
    <Input id="wd-new-task" name="new-task" label="New task" placeholder="Add a task" />
    <Button variant="primary" size="sm" style="margin-block-start: var(--wsu-space-2)">Add task</Button>
  </div>
</Window>

<Window title="bordered and accent" bordered variant="accent">
  <p class="wsu-prose" style="padding: var(--wsu-space-6) var(--wsu-space-4); text-align: center">Content stays exactly as legible either way.</p>
</Window>`,
    },
    props: {
      blade: [
        ['title', "''", 'What the window is showing, e.g. a filename. Omit for a bare bar.'],
        ['bordered', 'false', "Swaps the frame's own edge for the accent border color."],
        ['variant', "''", "'' | 'brand' | 'accent' | 'success' | 'danger'. Recolors the toolbar strip only, never the content slot."],
      ],
      vue: [
        ['title', "String, ''", 'What the window is showing, e.g. a filename. Omit for a bare bar.'],
        ['bordered', 'Boolean, false', "Swaps the frame's own edge for the accent border color."],
        ['variant', "String, ''", "'' | 'brand' | 'accent' | 'success' | 'danger'. Recolors the toolbar strip only, never the content slot."],
      ],
    },
  },

  {
    slug: 'phone',
    name: 'Phone',
    title: 'Phone',
    group: 'content',
    contract: 'wsu-phone',
    summary: 'A phone body around whatever the slot holds.',
    notes: [
      'Browser and Window are decoration: hiding their chrome loses nothing, because a screenshot or a filename already says what it needs to say on its own. A phone body is different. Its shape is what tells a sighted reader "this is what it looks like on a phone", a fact nothing else on the page states, so aria-hiding the frame the way the other two are hidden would remove that fact for anyone not looking at it.',
      'So this carries role="group" and a label instead of aria-hidden. The notch is the one piece with nothing of its own to say, and stays aria-hidden.',
      'A wallpaper is already just an <img> in wsu-phone__screen, sized to the slot the same way a full-bleed Browser screenshot is: nothing to add, and nothing this page builds twice.',
      '`variant` recolors the case, and the notch along with it so the notch still reads as a cutout in the case rather than a second color sitting on top of it. The bezel, the ring of hardware around the case, stays neutral regardless: a real case\'s rim does not usually match its shell either. Neither the case nor the notch carries text, so there is no foreground to prove contrast for here the way wsu-terminal below has to.',
    ],
    a11y: [
      'The frame is a labeled group rather than hidden, so the "on a phone" context a sighted reader gets from the shape has a spoken equivalent (1.1.1).',
      'The label is a prop rather than fixed text, so two phones on one page can be told apart instead of both announcing themselves identically.',
      'The slot content stays a plain, reachable child of the group. Nothing about labeling the frame removes or wraps what is inside it.',
    ],
    preview: `<div class="wsu-phone" role="group" aria-label="Phone preview">
  <span class="wsu-phone__notch" aria-hidden="true"></span>
  <div class="wsu-phone__screen">
    <p class="wsu-prose" style="padding:var(--wsu-space-4)">Next class: CSC 2110 at 10:30</p>
  </div>
</div>
<div class="wsu-phone wsu-phone--brand" role="group" aria-label="Phone preview, brand case" style="margin-inline-start:var(--wsu-space-4)">
  <span class="wsu-phone__notch" aria-hidden="true"></span>
  <div class="wsu-phone__screen">
    <p class="wsu-prose" style="padding:var(--wsu-space-4)">Next class: CSC 2110 at 10:30</p>
  </div>
</div>`,
    code: {
      html: `<div class="wsu-phone" role="group" aria-label="Phone preview">
  <span class="wsu-phone__notch" aria-hidden="true"></span>
  <div class="wsu-phone__screen">
    <p class="wsu-prose" style="padding:var(--wsu-space-4)">Next class: CSC 2110 at 10:30</p>
  </div>
</div>`,
      blade: `<x-wsu::phone>
    <p class="wsu-prose" style="padding:var(--wsu-space-4)">Next class: CSC 2110 at 10:30</p>
</x-wsu::phone>

<x-wsu::phone label="Phone preview, brand case" variant="brand">
    <p class="wsu-prose" style="padding:var(--wsu-space-4)">Next class: CSC 2110 at 10:30</p>
</x-wsu::phone>`,
      vue: `<Phone>
  <p class="wsu-prose" style="padding: var(--wsu-space-4)">Next class: CSC 2110 at 10:30</p>
</Phone>

<Phone label="Phone preview, brand case" variant="brand">
  <p class="wsu-prose" style="padding: var(--wsu-space-4)">Next class: CSC 2110 at 10:30</p>
</Phone>`,
    },
    props: {
      blade: [
        ['label', "'Phone preview'", 'What a screen reader hears in place of the shape a sighted reader sees.'],
        ['variant', "''", "'' | 'brand' | 'accent' | 'success' | 'danger'. Recolors the case and the notch."],
      ],
      vue: [
        ['label', "String, 'Phone preview'", 'What a screen reader hears in place of the shape a sighted reader sees.'],
        ['variant', "String, ''", "'' | 'brand' | 'accent' | 'success' | 'danger'. Recolors the case and the notch."],
      ],
    },
  },

  {
    slug: 'terminal',
    name: 'Terminal',
    title: 'Terminal',
    group: 'content',
    contract: 'wsu-terminal',
    summary: 'A recorded terminal session: what running something looked like, not code to take away.',
    notes: [
      'CodeBlock and this component are for opposite things. CodeBlock presents real code somebody is meant to take, which is why it has a language label and a copy button. This presents a pretend terminal, used to show what running something looks like, so it has neither: nobody copies a screenshot of a terminal, and offering a copy button on one would be a lie about what it is.',
      'Each line\'s prompt, the $ or > at the start, is part of the illustration rather than something a reader would want read out or selected, the same treatment a Timeline gives its marker. It is aria-hidden and unselectable in the stylesheet; the line\'s own text is never touched by that and stays exactly as reachable as any other text on the page.',
      'A line can carry highlight to point at the one line an example is actually about, the same job a highlighted line does in a diff. It reads with a heavier weight as well as a fill, so the emphasis never rests on color alone (1.4.1). A whole session can carry nowrap when its own line length is part of what it is showing, a long path or URL: the panel already scrolls horizontally, so nowrap keeps that one line exactly as recorded instead of folding it into lines that were never really there. Ordinary sessions leave both off and wrap, which is free for a screen reader and for reflow (1.4.10).',
      'The panel is a fixed dark surface in both themes, the same in light or dark, because a real terminal does not repaint itself when the page around it changes theme. `variant` is a fixed set drawn from the semantic layer instead (brand, accent, success, danger), the same one wsu-badge and wsu-alert already use: every line in this panel is plain text the component itself sets `color` on, never a caller\'s own markup, so the matching on-X/X pairing is proven at 7:1 against the whole panel, in both themes, by the token suite rather than asserted here.',
    ],
    a11y: [
      'The prompt is aria-hidden and CSS user-select: none, so it is announced by nothing and copied by nothing, the way the marker before a Timeline entry is (2.1.1, 1.1.1).',
      'pre carries tabindex="0" and role="region" with a required label, the same pairing CodeBlock and DataTable use for a horizontally scrolling area with nothing else focusable inside it (1.4.10, 2.1.1).',
      'Every line is a real code element in the document, not painted with CSS content, so a screen reader reads the command exactly as printed.',
      'highlight is a visual pointer, not a state, so it changes nothing in the accessibility tree; the heavier weight it carries alongside its fill is what keeps the emphasis from resting on color alone.',
    ],
    preview: `<pre class="wsu-terminal" tabindex="0" role="region" aria-label="Subscribing to the calendar feed"><code class="wsu-terminal__line"><span class="wsu-terminal__prompt" aria-hidden="true">$</span>curl -O webcal://calendar.wayne.edu/registration/ee6515.ics</code><code class="wsu-terminal__line"><span class="wsu-terminal__prompt" aria-hidden="true">&gt;</span>Downloading ee6515.ics...</code><code class="wsu-terminal__line"><span class="wsu-terminal__prompt" aria-hidden="true">&gt;</span>Done.</code></pre>
<pre class="wsu-terminal" tabindex="0" role="region" aria-label="Build output, with the failing line highlighted" style="margin-block-start:var(--wsu-space-4)"><code class="wsu-terminal__line"><span class="wsu-terminal__prompt" aria-hidden="true">$</span>npm run build</code><code class="wsu-terminal__line">Compiling 214 modules...</code><code class="wsu-terminal__line wsu-terminal__line--highlight"><span class="wsu-terminal__prompt" aria-hidden="true">&gt;</span>Error: budget.css exceeds the size limit</code></pre>
<pre class="wsu-terminal wsu-terminal--nowrap" tabindex="0" role="region" aria-label="Cloning the shared repository" style="margin-block-start:var(--wsu-space-4)"><code class="wsu-terminal__line"><span class="wsu-terminal__prompt" aria-hidden="true">$</span>git clone https://git.wayne.edu/cit/registration-tools/course-registration-shared-components.git</code></pre>
<pre class="wsu-terminal wsu-terminal--success" tabindex="0" role="region" aria-label="Tests passing, shown in the success color variant" style="margin-block-start:var(--wsu-space-4)"><code class="wsu-terminal__line"><span class="wsu-terminal__prompt" aria-hidden="true">$</span>npm test</code><code class="wsu-terminal__line">247 passed</code></pre>`,
    code: {
      html: `<pre class="wsu-terminal" tabindex="0" role="region" aria-label="Subscribing to the calendar feed"><code class="wsu-terminal__line"><span class="wsu-terminal__prompt" aria-hidden="true">$</span>curl -O webcal://calendar.wayne.edu/registration/ee6515.ics</code><code class="wsu-terminal__line"><span class="wsu-terminal__prompt" aria-hidden="true">&gt;</span>Downloading ee6515.ics...</code><code class="wsu-terminal__line"><span class="wsu-terminal__prompt" aria-hidden="true">&gt;</span>Done.</code></pre>`,
      blade: `<x-wsu::terminal label="Subscribing to the calendar feed" :lines="[
    ['prompt' => '$', 'text' => 'curl -O webcal://calendar.wayne.edu/registration/ee6515.ics'],
    ['prompt' => '>', 'text' => 'Downloading ee6515.ics...'],
    ['prompt' => '>', 'text' => 'Done.'],
]" />

<x-wsu::terminal label="Tests passing" variant="success" :lines="[
    ['prompt' => '$', 'text' => 'npm test'],
    ['text' => '247 passed'],
]" />`,
      vue: `<Terminal
  label="Subscribing to the calendar feed"
  :lines="[
    { prompt: '$', text: 'curl -O webcal://calendar.wayne.edu/registration/ee6515.ics' },
    { prompt: '>', text: 'Downloading ee6515.ics...' },
    { prompt: '>', text: 'Done.' },
  ]"
/>

<Terminal
  label="Tests passing"
  variant="success"
  :lines="[
    { prompt: '$', text: 'npm test' },
    { text: '247 passed' },
  ]"
/>`,
    },
    props: {
      blade: [
        ['lines', 'required', '[{ prompt, text, highlight }]. prompt is optional, for a continuation line with no leading $ or >. highlight marks the one line an example is about.'],
        ['label', "'terminal output'", 'Names the scrollable region for a line too long to fit.'],
        ['nowrap', 'false', 'Scrolls a long line instead of wrapping it, for a line whose own length is part of what it shows.'],
        ['variant', "''", "'' | 'brand' | 'accent' | 'success' | 'danger'. Recolors the whole panel, proven at 7:1 against its own text."],
      ],
      vue: [
        ['lines', 'Array, required', '[{ prompt, text, highlight }]. prompt is optional, for a continuation line with no leading $ or >. highlight marks the one line an example is about.'],
        ['label', "String, 'terminal output'", 'Names the scrollable region for a line too long to fit.'],
        ['nowrap', 'Boolean, false', 'Scrolls a long line instead of wrapping it, for a line whose own length is part of what it shows.'],
        ['variant', "String, ''", "'' | 'brand' | 'accent' | 'success' | 'danger'. Recolors the whole panel, proven at 7:1 against its own text."],
      ],
    },
  },

  {
    slug: 'countdown',
    name: 'Countdown',
    title: 'Countdown',
    group: 'content',
    contract: 'wsu-countdown',
    summary: 'A count to a fixed moment, such as a registration deadline or an application closing.',
    notes: [
      'The ticking carries no script of its own. data-wsu-countdown and the attributes beside it are read by the shared runtime in @waynestate/wayne-ui-css/theme, the same module the static, raw PHP and Blade paths load directly, so every path answers how much time is left the same way, rather than running four separate interval timers that could each round differently. On the Vue path that runtime is wired up by useChromeRuntime, which AppShell calls, so a Countdown rendered outside an AppShell shows 00 for every unit and never moves.',
      'The digits are cosmetic. The value a screen reader user needs is the labeled <time role="timer" aria-live="off">, read on request rather than announced on every tick, because a live region repeating itself every second would drown out the rest of the page.',
      'The pause button is the WCAG 2.2.2 mechanism for a display that moves on its own for more than five seconds with nothing essential riding on the motion. Pausing freezes the digits and the time text. It never freezes the target moment itself, which keeps arriving on schedule whether the display is paused or not.',
    ],
    a11y: [
      'The value lives in a labeled time with role="timer" and aria-live="off", read on request rather than forced onto the page every second (4.1.2, 4.1.3).',
      'A pause control for content that moves on its own past five seconds (2.2.2).',
      'Pausing stops the display, never the deadline it counts to.',
    ],
    preview: `<div class="wsu-countdown" data-wsu-countdown data-wsu-countdown-target="2027-11-08T23:59:00-05:00" data-wsu-countdown-label="Registration">
  <p class="wsu-countdown__label" id="countdown-preview-label">Registration closes in</p>
  <time class="wsu-countdown__value" role="timer" aria-live="off" aria-labelledby="countdown-preview-label" data-wsu-countdown-time datetime="P0DT0H0M0S">
    <span class="wsu-countdown__segment"><span class="wsu-countdown__number" data-wsu-countdown-days>00</span><span class="wsu-countdown__unit">days</span></span>
    <span class="wsu-countdown__segment"><span class="wsu-countdown__number" data-wsu-countdown-hours>00</span><span class="wsu-countdown__unit">hours</span></span>
    <span class="wsu-countdown__segment"><span class="wsu-countdown__number" data-wsu-countdown-minutes>00</span><span class="wsu-countdown__unit">minutes</span></span>
    <span class="wsu-countdown__segment"><span class="wsu-countdown__number" data-wsu-countdown-seconds>00</span><span class="wsu-countdown__unit">seconds</span></span>
  </time>
  <button type="button" class="wsu-btn wsu-btn--outline wsu-btn--sm wsu-countdown__pause" data-wsu-countdown-pause aria-pressed="false">
    <span class="wsu-countdown__pause-state" data-wsu-countdown-pause-state="running">
      <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-pause"/></svg>
      Pause
    </span>
    <span class="wsu-countdown__pause-state" data-wsu-countdown-pause-state="paused" hidden>
      <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-play"/></svg>
      Resume
    </span>
  </button>
  <p class="wsu-countdown__status wsu-sr-only" role="status" data-wsu-countdown-status></p>
</div>`,
    code: {
      html: `<div class="wsu-countdown" data-wsu-countdown data-wsu-countdown-target="2027-11-08T23:59:00-05:00" data-wsu-countdown-label="Registration">
  <p class="wsu-countdown__label" id="countdown-registration-label">Registration closes in</p>

  <time class="wsu-countdown__value" role="timer" aria-live="off"
        aria-labelledby="countdown-registration-label" data-wsu-countdown-time datetime="P0DT0H0M0S">
    <span class="wsu-countdown__segment"><span class="wsu-countdown__number" data-wsu-countdown-days>00</span><span class="wsu-countdown__unit">days</span></span>
    <span class="wsu-countdown__segment"><span class="wsu-countdown__number" data-wsu-countdown-hours>00</span><span class="wsu-countdown__unit">hours</span></span>
    <span class="wsu-countdown__segment"><span class="wsu-countdown__number" data-wsu-countdown-minutes>00</span><span class="wsu-countdown__unit">minutes</span></span>
    <span class="wsu-countdown__segment"><span class="wsu-countdown__number" data-wsu-countdown-seconds>00</span><span class="wsu-countdown__unit">seconds</span></span>
  </time>

  <button type="button" class="wsu-btn wsu-btn--outline wsu-btn--sm wsu-countdown__pause" data-wsu-countdown-pause aria-pressed="false">
    <span class="wsu-countdown__pause-state" data-wsu-countdown-pause-state="running">Pause</span>
    <span class="wsu-countdown__pause-state" data-wsu-countdown-pause-state="paused" hidden>Resume</span>
  </button>

  <p class="wsu-countdown__status wsu-sr-only" role="status" data-wsu-countdown-status></p>
</div>`,
      blade: `<x-wsu::countdown
    target="2027-11-08T23:59:00-05:00"
    label="Registration closes in"
    subject="Registration" />`,
      vue: `<!-- Needs an AppShell ancestor: it calls useChromeRuntime, which is what
     runs the clock. -->
<Countdown
  target="2027-11-08T23:59:00-05:00"
  label="Registration closes in"
  subject="Registration"
/>`,
    },
    props: {
      blade: [
        ['target', 'required', 'ISO 8601 moment this counts down to. Throws if omitted.'],
        ['label', "'Time remaining'", 'The sentence read beside the digits.'],
        ['subject', "'Time'", 'The noun used once the target has passed.'],
      ],
      vue: [
        ['target', 'String, required', 'ISO 8601 moment this counts down to.'],
        ['label', "String, 'Time remaining'", 'The sentence read beside the digits.'],
        ['subject', "String, 'Time'", 'The noun used once the target has passed.'],
      ],
    },
  },

  {
    slug: 'divider',
    name: 'Divider',
    title: 'Divider',
    group: 'content',
    contract: 'wsu-divider',
    summary: 'A rule between blocks of content, with an optional label.',
    notes: [
      'role="separator" rather than <hr>. <hr> cannot contain the label, so a divider reading "Saved plans" between two sections would have to paint the word as a pseudo-element, which puts it in front of sighted users and nowhere in the accessibility tree. The label here is real content instead.',
      'An unlabeled divider renders with nothing between its rules, the same shape a plain <hr> would have drawn anyway, so leaving the label out costs nothing.',
    ],
    a11y: [
      'role="separator" names what the rule is for (1.3.1).',
      'A vertical divider carries aria-orientation="vertical" so its role is not assumed to be horizontal.',
    ],
    preview: `<p class="wsu-prose">Your registered courses.</p>
<div class="wsu-divider" role="separator">Saved plans</div>
<p class="wsu-prose">Plans you have not registered for yet.</p>`,
    code: {
      html: `<div class="wsu-divider" role="separator">Saved plans</div>

<div class="wsu-divider wsu-divider--vertical" role="separator" aria-orientation="vertical">Saved plans</div>`,
      blade: `<x-wsu::divider>Saved plans</x-wsu::divider>

<x-wsu::divider vertical>Saved plans</x-wsu::divider>`,
      vue: `<Divider>Saved plans</Divider>

<Divider vertical>Saved plans</Divider>`,
    },
    props: {
      blade: [['vertical', 'false', 'Sets aria-orientation="vertical" and the vertical rule.']],
      vue: [['vertical', 'Boolean, false', 'Sets aria-orientation="vertical" and the vertical rule.']],
    },
  },

  {
    slug: 'text-rotate',
    name: 'TextRotate',
    title: 'Text rotate',
    group: 'content',
    contract: 'wsu-rotator',
    summary: 'A short list of facts, shown one at a time. An announcement strip, not a marketing carousel.',
    notes: [
      'The rotation carries no script of its own. data-wsu-rotate and the attributes beside it are read by the shared runtime in @waynestate/wayne-ui-css/theme, the same module the static, raw PHP and Blade paths load directly, so this is one implementation rather than four. On the Vue path that runtime is wired up by useChromeRuntime, which AppShell calls, so a TextRotate rendered outside an AppShell shows only its first item and never advances.',
      'Every item is real markup in the page the whole time. Only which one carries data-wsu-rotate-active, and therefore which one the stylesheet renders at full opacity, ever changes. A screen reader user who reaches this control gets the whole list, in document order, rather than whichever phrase happened to be on screen when they arrived.',
      'The pause button is the same WCAG 2.2.2 mechanism Countdown carries, for the same reason: this moves on its own, indefinitely, with nothing essential riding on the rotation itself.',
    ],
    a11y: [
      'Every item stays in the accessibility tree, so nothing here depends on catching a phrase before it rotates away (1.3.1).',
      'A pause control for content that moves on its own past five seconds (2.2.2).',
      'The list is labeled, so a screen reader announces what the rotating items are examples of.',
    ],
    preview: `<div class="wsu-rotator" data-wsu-rotate data-wsu-rotate-interval="6000">
  <p class="wsu-rotator__label" id="rotate-preview-label">Announcements</p>
  <ul class="wsu-rotator__list" aria-labelledby="rotate-preview-label">
    <li class="wsu-rotator__item" data-wsu-rotate-active>2 seats just opened in CSC 2110.</li>
    <li class="wsu-rotator__item">Advising hours are extended through Friday.</li>
    <li class="wsu-rotator__item">Financial aid disbursements begin January 15.</li>
  </ul>
  <button type="button" class="wsu-btn wsu-btn--icon wsu-btn--ghost wsu-rotator__pause" data-wsu-rotate-pause aria-pressed="false">
    <span class="wsu-rotator__pause-state" data-wsu-rotate-pause-state="running">
      <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-pause"/></svg>
      <span class="wsu-sr-only">Pause announcements</span>
    </span>
    <span class="wsu-rotator__pause-state" data-wsu-rotate-pause-state="paused" hidden>
      <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-play"/></svg>
      <span class="wsu-sr-only">Resume announcements</span>
    </span>
  </button>
</div>`,
    code: {
      html: `<div class="wsu-rotator" data-wsu-rotate data-wsu-rotate-interval="6000">
  <p class="wsu-rotator__label" id="announcements-label">Announcements</p>

  <ul class="wsu-rotator__list" aria-labelledby="announcements-label">
    <li class="wsu-rotator__item" data-wsu-rotate-active>2 seats just opened in CSC 2110.</li>
    <li class="wsu-rotator__item">Advising hours are extended through Friday.</li>
    <li class="wsu-rotator__item">Financial aid disbursements begin January 15.</li>
  </ul>

  <button type="button" class="wsu-btn wsu-btn--icon wsu-btn--ghost wsu-rotator__pause" data-wsu-rotate-pause aria-pressed="false">
    <span class="wsu-rotator__pause-state" data-wsu-rotate-pause-state="running">Pause</span>
    <span class="wsu-rotator__pause-state" data-wsu-rotate-pause-state="paused" hidden>Resume</span>
  </button>
</div>`,
      blade: `<x-wsu::text-rotate
    label="Announcements"
    :interval="6000"
    :items="[
        '2 seats just opened in CSC 2110.',
        'Advising hours are extended through Friday.',
        'Financial aid disbursements begin January 15.',
    ]" />`,
      vue: `<!-- Needs an AppShell ancestor: it calls useChromeRuntime, which is what
     advances the list. -->
<TextRotate
  label="Announcements"
  :interval="6000"
  :items="[
    '2 seats just opened in CSC 2110.',
    'Advising hours are extended through Friday.',
    'Financial aid disbursements begin January 15.',
  ]"
/>`,
    },
    props: {
      blade: [
        ['items', '[]', 'At least two, or the second item never rotates in.'],
        ['label', "'Announcements'", 'Names the list for screen reader users.'],
        ['interval', '5000', 'Milliseconds between rotations.'],
      ],
      vue: [
        ['items', 'Array, []', 'At least two, or the second item never rotates in.'],
        ['label', "String, 'Announcements'", 'Names the list for screen reader users.'],
        ['interval', 'Number, 5000', 'Milliseconds between rotations.'],
      ],
    },
  },

  {
    slug: 'timeline',
    name: 'Timeline',
    title: 'Timeline',
    group: 'content',
    contract: 'wsu-timeline',
    summary: 'A sequence of dated events, read as one history.',
    notes: [
      'An <ol>, because the order is the information (1.3.2): reordering these entries changes what happened when. Each item is a real list item with a real time element, not a styled div, so the dates it carries are machine readable as well as visible.',
      'The marker dot is a generated, aria-hidden span. The date and title beside it already say everything the dot would otherwise stand in for.',
      'Not the same job as a step in a process still under way. A timeline is a record of what already happened, so the two never share a marker class.',
    ],
    a11y: [
      'An ordered list, so position and count are announced (1.3.2).',
      'time carries the machine-readable datetime; the marker is decorative and aria-hidden (1.1.1).',
    ],
    preview: `<ol class="wsu-timeline">
  <li class="wsu-timeline__item">
    <span class="wsu-timeline__marker" aria-hidden="true"></span>
    <time class="wsu-timeline__time" datetime="2026-10-13">Oct 13</time>
    <p class="wsu-timeline__title">Priority registration opened</p>
  </li>
  <li class="wsu-timeline__item">
    <span class="wsu-timeline__marker" aria-hidden="true"></span>
    <time class="wsu-timeline__time" datetime="2027-01-11">Jan 11</time>
    <p class="wsu-timeline__title">Winter term begins</p>
  </li>
  <li class="wsu-timeline__item">
    <span class="wsu-timeline__marker" aria-hidden="true"></span>
    <time class="wsu-timeline__time" datetime="2027-11-08">Nov 8</time>
    <p class="wsu-timeline__title">Registration closes</p>
  </li>
</ol>`,
    code: {
      html: `<ol class="wsu-timeline">
  <li class="wsu-timeline__item">
    <span class="wsu-timeline__marker" aria-hidden="true"></span>
    <time class="wsu-timeline__time" datetime="2026-10-13">Oct 13</time>
    <p class="wsu-timeline__title">Priority registration opened</p>
  </li>
  <li class="wsu-timeline__item">
    <span class="wsu-timeline__marker" aria-hidden="true"></span>
    <time class="wsu-timeline__time" datetime="2027-11-08">Nov 8</time>
    <p class="wsu-timeline__title">Registration closes</p>
  </li>
</ol>`,
      blade: `<x-wsu::timeline :items="[
    ['time' => 'Oct 13', 'datetime' => '2026-10-13', 'title' => 'Priority registration opened'],
    ['time' => 'Nov 8', 'datetime' => '2027-11-08', 'title' => 'Registration closes'],
]" />`,
      vue: `<Timeline
  :items="[
    { time: 'Oct 13', datetime: '2026-10-13', title: 'Priority registration opened' },
    { time: 'Nov 8', datetime: '2027-11-08', title: 'Registration closes' },
  ]"
/>`,
    },
    props: {
      blade: [['items', '[]', '[{ time, datetime, title }]. datetime is the machine-readable ISO value.']],
      vue: [['items', 'Array, []', '[{ time, datetime, title }]. datetime is the machine-readable ISO value.']],
    },
  },

  {
    slug: 'dialog',
    name: 'Dialog',
    title: 'Dialog',
    group: 'feedback',
    summary: 'A native dialog element, opened modally.',
    notes: [
      'The native element rather than a div with role="dialog". showModal gives focus trapping, the inert background, Escape and the top layer without any of it being reimplemented.',
      'Entry and exit need @starting-style and transition-behavior: allow-discrete together. Without both, display flips instantly and there is nothing to transition.',
      'Never transition visibility on something script focuses when it opens. A discrete property with allow-discrete does not commit its flip synchronously, so focus() runs against a still-hidden element and is silently ignored.',
    ],
    a11y: [
      'aria-labelledby points at the dialog heading (4.1.2).',
      'Focus returns to the control that opened it on close (2.4.3).',
      'Escape closes when dismissible, which the native element handles.',
    ],
    preview: `<div class="wsu-card" style="max-inline-size:28rem">
  <div class="wsu-dialog__header">
    <h2 id="d-title">Drop CSC 2110?</h2>
    <button class="wsu-btn wsu-btn--icon wsu-btn--ghost" type="button">
      <span class="wsu-sr-only">Close dialog</span>
      <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-x"/></svg>
    </button>
  </div>
  <p class="wsu-prose">Dropping after 8 November leaves a W on your transcript.</p>
  <div class="wsu-dialog__footer">
    <button class="wsu-btn wsu-btn--danger" type="button">Drop course</button>
    <button class="wsu-btn wsu-btn--ghost" type="button">Keep it</button>
  </div>
</div>
<p class="wsu-prose" style="margin-block-start:1rem;font-size:.875rem">
  Shown open and inline, because a modal in a preview frame would trap focus in the frame.
</p>`,
    code: {
      html: `<dialog class="wsu-dialog" id="drop-course" aria-labelledby="drop-title">
  <div class="wsu-dialog__header">
    <h2 id="drop-title">Drop CSC 2110?</h2>
    <button class="wsu-btn wsu-btn--icon wsu-btn--ghost" type="button" data-wsu-dialog-close>
      <span class="wsu-sr-only">Close dialog</span>
      <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-x"/></svg>
    </button>
  </div>

  <p>Dropping after 8 November leaves a W on your transcript.</p>

  <div class="wsu-dialog__footer">
    <button class="wsu-btn wsu-btn--danger" type="button">Drop course</button>
    <button class="wsu-btn wsu-btn--ghost" type="button" data-wsu-dialog-close>Keep it</button>
  </div>
</dialog>

<script>
  document.querySelector('#open').addEventListener('click', () => {
    document.querySelector('#drop-course').showModal()
  })
</script>`,
      blade: `<x-wsu::dialog id="drop-course" title="Drop CSC 2110?">
    <p>Dropping after 8 November leaves a W on your transcript.</p>

    <x-slot:footer>
        <x-wsu::button variant="danger">Drop course</x-wsu::button>
        <x-wsu::button variant="ghost" data-wsu-dialog-close>Keep it</x-wsu::button>
    </x-slot:footer>
</x-wsu::dialog>`,
      vue: `<Dialog v-model:open="confirming" title="Drop CSC 2110?">
  <p>Dropping after 8 November leaves a W on your transcript.</p>

  <template #footer>
    <Button variant="danger" @click="drop">Drop course</Button>
    <Button variant="ghost" @click="confirming = false">Keep it</Button>
  </template>
</Dialog>`,
    },
    props: {
      blade: [['id', 'required', 'Used by the open and close triggers.'], ['title', 'null', 'Rendered as the dialog heading.'], ['dismissible', 'true', 'Escape and the close button.']],
      vue: [
        ['open', 'Boolean, false', 'Use v-model:open.'],
        ['title / titleLevel', "String, '' / Number, 2", 'Names the dialog.'],
        ['dismissible', 'Boolean, true', 'Allow Escape and the close button.'],
        ['closeLabel', "String, 'Close dialog'", 'Accessible name for the close button.'],
      ],
    },
  },

  {
    slug: 'empty-state',
    name: 'EmptyState',
    title: 'Empty state',
    group: 'feedback',
    contract: 'wsu-empty',
    summary: 'There is nothing here yet, and here is what would change that.',
    notes: [
      'An empty region with no explanation is indistinguishable from a page that failed to load, so this always says something and usually offers the action that would fill it.',
      'role="status", so the message is announced when a filter or search empties the list. Otherwise a screen reader user applies a filter, hears nothing, and goes looking for results that are not there.',
      'The display-size icon uses .wsu-icon--lg rather than an inline style, so Blade, Vue and static HTML emit the same markup.',
    ],
    a11y: ['role="status" for the live announcement (4.1.3).', 'The icon is decorative and the text carries the message (1.1.1).'],
    preview: `<div class="wsu-empty">
  <svg class="wsu-icon wsu-icon--lg" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-book-open"/></svg>
  <p>No saved course plans yet.</p>
  <button class="wsu-btn wsu-btn--outline wsu-btn--sm" type="button">Create a plan</button>
</div>`,
    code: {
      html: `<div class="wsu-empty" role="status">
  <svg class="wsu-icon wsu-icon--lg" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-book-open"/></svg>
  <p>No saved course plans yet.</p>
  <button class="wsu-btn wsu-btn--outline wsu-btn--sm" type="button">Create a plan</button>
</div>`,
      blade: `<x-wsu::empty-state icon="book-open" message="No saved course plans yet.">
    <x-slot:action>
        <x-wsu::button variant="outline" size="sm">Create a plan</x-wsu::button>
    </x-slot:action>
</x-wsu::empty-state>`,
      vue: `<EmptyState icon="book-open" message="No saved course plans yet.">
  <template #action>
    <Button variant="outline" size="sm">Create a plan</Button>
  </template>
</EmptyState>`,
    },
    props: {
      blade: [['icon', 'null', 'Rendered at display size.'], ['message', 'null', 'Or use the default slot.'], ['live', 'true', 'role="status". Turn off for a state that is present on first paint.']],
      vue: [
        ['icon', "String, ''", 'Rendered at display size.'],
        ['message', "String, ''", 'Or use the default slot.'],
        ['live', 'Boolean, true', 'role="status". Set false for a state that is present on first paint.'],
      ],
    },
  },

  {
    slug: 'alert',
    name: 'Alert',
    title: 'Alert',
    group: 'feedback',
    contract: 'wsu-alert',
    summary: 'A status message with an icon, a title and a role that matches its urgency.',
    notes: [
      'Every variant carries an icon and a title. Status conveyed only by a green or red background is invisible to anyone who cannot distinguish the hues.',
      'role="status" by default, not role="alert". An alert interrupts whatever the screen reader is currently saying, which is right for "your session expires in one minute" and wrong for the four notices a dashboard renders on load.',
      'The Vue component also prefixes a screen-reader-only word (Success, Warning, Error) so the variant is spoken, not just drawn.',
    ],
    a11y: [
      'Icon plus text plus color (1.4.1).',
      'role="status" is polite, role="alert" is assertive. Choose deliberately (4.1.3).',
    ],
    preview: `<div style="display:grid;gap:1rem">
  <div class="wsu-alert wsu-alert--info" role="status">
    <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-info"/></svg>
    <div class="wsu-alert__body"><p class="wsu-alert__title">Registration opens Monday</p><p>Appointment times are in Academica.</p></div>
  </div>
  <div class="wsu-alert wsu-alert--success" role="status">
    <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-circle-check"/></svg>
    <div class="wsu-alert__body"><p class="wsu-alert__title">Tuition assessed</p><p>Your winter balance is available in Academica.</p></div>
  </div>
  <div class="wsu-alert wsu-alert--warning" role="status">
    <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-triangle-alert"/></svg>
    <div class="wsu-alert__body"><p class="wsu-alert__title">Advising hold</p><p>Meet with an advisor before registering for more than 12 credits.</p></div>
  </div>
  <div class="wsu-alert wsu-alert--danger" role="alert">
    <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-circle-alert"/></svg>
    <div class="wsu-alert__body"><p class="wsu-alert__title">Registration failed</p><p>The section closed while you were on this page.</p></div>
  </div>
</div>`,
    code: {
      html: `<div class="wsu-alert wsu-alert--warning" role="status">
  <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-triangle-alert"/></svg>
  <div class="wsu-alert__body">
    <p class="wsu-alert__title">Advising hold</p>
    <p>Meet with an advisor before registering for more than 12 credits.</p>
  </div>
</div>`,
      blade: `<x-wsu::alert variant="warning" title="Advising hold">
    Meet with an advisor before registering for more than 12 credits.
</x-wsu::alert>

{{-- Interrupts. Reserve it for something the user must act on now. --}}
<x-wsu::alert variant="danger" title="Session expiring" assertive>
    You will be signed out in one minute.
</x-wsu::alert>`,
      vue: `<Alert variant="warning" title="Advising hold">
  Meet with an advisor before registering for more than 12 credits.
</Alert>`,
    },
    props: {
      blade: [
        ['variant', "'info'", 'info, success, warning or danger. Sets the icon too.'],
        ['title', 'null', 'The message in words, so meaning survives without color.'],
        ['assertive', 'false', 'role="alert" instead of role="status".'],
      ],
      vue: [
        ['variant', "String, 'info'", 'info, success, warning or danger.'],
        ['title', "String, ''", 'Rendered above the body.'],
        ['role', "String, ''", 'Overrides the role. danger defaults to alert, everything else to status.'],
      ],
    },
  },

  {
    slug: 'toast',
    name: 'Toast',
    title: 'Toast',
    group: 'feedback',
    summary: 'A transient message in a live region, paused while it has focus or the pointer.',
    notes: [
      'The container is a labeled region that pauses its timers on mouseenter and focusin. A message that disappears while someone is reading it or tabbing to its dismiss button fails 2.2.1.',
      'A toast is the wrong place for anything the user must act on. If it matters, it belongs on the page.',
    ],
    a11y: [
      'role="status" normally, role="alert" for the danger variant (4.1.3).',
      'Timers pause on hover and focus (2.2.1).',
      'Dismiss is a real button with a name (4.1.2).',
    ],
    preview: `<div class="wsu-toasts" role="region" aria-label="Notifications" style="position:static;max-inline-size:26rem">
  <div class="wsu-toast wsu-alert--success" role="status">
    <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-circle-check"/></svg>
    <div class="wsu-alert__body">
      <span class="wsu-sr-only">Success:</span>
      <p class="wsu-alert__title">Course added</p>
      CSC 2110 is on your schedule.
    </div>
    <button class="wsu-btn wsu-btn--icon wsu-btn--ghost wsu-btn--sm" type="button">
      <span class="wsu-sr-only">Dismiss notification</span>
      <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-x"/></svg>
    </button>
  </div>
</div>`,
    code: {
      html: `<div class="wsu-toasts" role="region" aria-label="Notifications">
  <div class="wsu-toast wsu-alert--success" role="status">
    <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-circle-check"/></svg>
    <div class="wsu-alert__body">
      <span class="wsu-sr-only">Success:</span>
      <p class="wsu-alert__title">Course added</p>
      CSC 2110 is on your schedule.
    </div>
    <button class="wsu-btn wsu-btn--icon wsu-btn--ghost wsu-btn--sm" type="button">
      <span class="wsu-sr-only">Dismiss notification</span>
      <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-x"/></svg>
    </button>
  </div>
</div>`,
      blade: `{{-- No Blade component. A Blade page that has just done something
     should say so on the page, with <x-wsu::alert>, rather than in a
     message that vanishes on the next navigation. --}}
<x-wsu::alert variant="success" title="Course added">
    CSC 2110 is on your schedule.
</x-wsu::alert>`,
      vue: `<!-- Once, in the shell -->
<Toasts label="Notifications" />

<script setup>
import { pushToast } from '@waynestate/wayne-ui-vue'

pushToast({ variant: 'success', title: 'Course added', message: 'CSC 2110 is on your schedule.' })
</script>`,
    },
    props: {
      blade: [],
      vue: [
        ['Toasts label', "String, 'Notifications'", 'Names the live region.'],
        ['variant', "String, 'info'", 'info, success, warning or danger.'],
        ['title / message', "String, ''", 'Title is optional, message is not.'],
        ['dismissLabel', "String, 'Dismiss notification'", 'Accessible name for the close button.'],
      ],
    },
  },

  {
    slug: 'skeleton',
    name: 'Skeleton',
    title: 'Skeleton',
    group: 'feedback',
    summary: 'A loading placeholder that is announced once and drawn as decoration.',
    notes: [
      'The shape itself is aria-hidden. A screen reader reading twelve gray rectangles is worse than silence.',
      'A single visually hidden status carries the announcement. Set label to empty where a surrounding region already says it is loading.',
      'The shimmer respects prefers-reduced-motion through the global rule in base.css.',
    ],
    a11y: ['Decoration is hidden (1.1.1).', 'One polite status rather than one per shape (4.1.3).'],
    preview: `<div style="display:grid;gap:.5rem;max-inline-size:24rem">
  <span class="wsu-skeleton" aria-hidden="true" style="display:block;inline-size:60%;block-size:1.5rem"></span>
  <span class="wsu-skeleton" aria-hidden="true" style="display:block;inline-size:100%;block-size:1rem"></span>
  <span class="wsu-skeleton" aria-hidden="true" style="display:block;inline-size:90%;block-size:1rem"></span>
</div>`,
    code: {
      html: `<span class="wsu-skeleton" aria-hidden="true" style="display:block;inline-size:60%;block-size:1.5rem"></span>
<span class="wsu-sr-only" role="status">Loading</span>`,
      blade: `{{-- Server-rendered pages have nothing to skeleton. Use it in a Blade
     page only where a fragment is fetched after first paint. --}}
<span class="wsu-skeleton" aria-hidden="true" style="display:block;block-size:1rem"></span>`,
      vue: `<Skeleton width="60%" height="1.5rem" />
<Skeleton width="100%" height="1rem" label="" />
<Skeleton width="90%" height="1rem" label="" />`,
    },
    props: {
      blade: [],
      vue: [
        ['width / height', "String, '100%' / '1rem'", 'Any CSS length.'],
        ['label', "String, 'Loading'", 'Announced once. Empty to stay silent.'],
      ],
    },
  },

  {
    slug: 'loading',
    name: 'Loading',
    title: 'Loading',
    group: 'feedback',
    contract: 'wsu-loading',
    summary: 'An in-progress marker with a text label beside it.',
    notes: [
      'The same division of labor as StatusDot: the spinner is decorative and aria-hidden, the word is what tells anyone, sighted or not, what is happening (1.4.1).',
      'role="status" makes the whole thing a polite live region, so replacing the label, "Saving changes…" to "Changes saved", is announced without moving focus.',
      'label is required on every path. Blade and the standalone function throw rather than render an unnamed spinner (4.1.2).',
    ],
    a11y: [
      'Text plus the spinner, never the spinner alone (1.4.1).',
      'role="status" announces a change in the label without an interruption (4.1.3).',
    ],
    preview: `<span class="wsu-loading wsu-loading--brand" role="status">
  <span class="wsu-loading__spinner" aria-hidden="true"></span>
  Saving changes…
</span>`,
    code: {
      html: `<span class="wsu-loading wsu-loading--brand" role="status">
  <span class="wsu-loading__spinner" aria-hidden="true"></span>
  Saving changes…
</span>`,
      blade: `<x-wsu::loading label="Saving changes…" />`,
      vue: `<Loading label="Saving changes…" />`,
    },
    props: {
      blade: [
        ['label', 'required', 'Throws if omitted (WCAG 4.1.2).'],
        ['variant', "'brand'", 'brand, accent, success or danger.'],
      ],
      vue: [
        ['label', 'String, required', 'Throws if omitted (WCAG 4.1.2).'],
        ['variant', "String, 'brand'", 'brand, accent, success or danger.'],
      ],
    },
  },

  {
    slug: 'progress',
    name: 'Progress',
    title: 'Progress',
    group: 'feedback',
    contract: 'wsu-progress',
    summary: 'A determinate progress bar, or an indeterminate one for a wait whose length nobody knows yet.',
    notes: [
      '<progress> already tells assistive technology its role and current value. What it cannot supply on its own is what the number means, so label is required on every path, and Blade and the standalone function throw rather than render "40 percent" of nothing in particular (4.1.2).',
      "Leaving value unset renders the browser's own indeterminate state rather than a fake animation standing in for one.",
      'This example lives on the internal template, where it shows a signed-in student\'s own credits toward a requirement. The public catalog page is browsed anonymously, with nobody signed in to have progress to show.',
    ],
    a11y: [
      'label is required, because a number with nothing to say it is 40 percent of is worse than silence (4.1.2).',
      'Native <progress> carries its role and value to assistive technology without any ARIA added by hand.',
    ],
    preview: `<progress class="wsu-progress wsu-progress--brand" value="12" max="15" aria-label="Credits enrolled toward the 15 required">12/15</progress>`,
    code: {
      html: `<progress class="wsu-progress wsu-progress--brand" value="12" max="15"
           aria-label="Credits enrolled toward the 15 required">12/15</progress>

<!-- Indeterminate: value is omitted, not zero -->
<progress class="wsu-progress wsu-progress--brand" max="100" aria-label="Submitting your request"></progress>`,
      blade: `<x-wsu::progress label="Credits enrolled toward the 15 required" :value="12" :max="15" />`,
      vue: `<Progress label="Credits enrolled toward the 15 required" :value="12" :max="15" />`,
    },
    props: {
      blade: [
        ['label', 'required', 'Throws if omitted (WCAG 4.1.2).'],
        ['value', 'null', 'Omit for an indeterminate bar.'],
        ['max', '100', 'The value progress counts toward.'],
        ['variant', "'brand'", 'brand, accent, success or danger.'],
      ],
      vue: [
        ['label', 'String, required', 'Throws if omitted (WCAG 4.1.2).'],
        ['value', 'Number or String, undefined', 'Omit for an indeterminate bar.'],
        ['max', 'Number or String, 100', 'The value progress counts toward.'],
        ['variant', "String, 'brand'", 'brand, accent, success or danger.'],
      ],
    },
  },

  /* ===================================================================== forms */

  {
    slug: 'input',
    name: 'Input',
    title: 'Input',
    group: 'forms',
    contract: 'wsu-field',
    summary: 'A labeled text field with its hint above and its error below, both wired with aria-describedby.',
    notes: [
      'The hint sits above the control so it is read before the user starts typing rather than discovered afterwards.',
      'The error is text, has an icon, and is referenced by aria-describedby. Never the red border alone.',
      'autocomplete is left to the caller and not defaulted. WCAG 1.3.5 wants the right token for fields that collect information about the user, and there is no token the component could guess that would be right more often than it was wrong.',
      'A placeholder is not a label. It disappears on focus, it has lower contrast, and it is gone by the time someone checks what they typed.',
    ],
    a11y: [
      'A real label with for pointing at the control (1.3.1, 3.3.2).',
      'aria-invalid and aria-describedby on error (3.3.1).',
      '(required) in the label text, not an asterisk that only sighted users can decode.',
    ],
    preview: `<div style="max-inline-size:26rem;display:grid;gap:1rem">
  <div class="wsu-field">
    <label class="wsu-field__label" for="p-course">Course number <span class="wsu-field__required">(required)</span></label>
    <p class="wsu-field__hint" id="p-course-hint">Subject and catalog number, for example CSC 2110.</p>
    <input class="wsu-input" id="p-course" name="course" value="MAT 2010" required aria-describedby="p-course-hint" autocomplete="off">
  </div>
  <div class="wsu-field">
    <label class="wsu-field__label" for="p-reason">Reason <span class="wsu-field__required">(required)</span></label>
    <textarea class="wsu-textarea" id="p-reason" name="reason" required aria-invalid="true" aria-describedby="p-reason-error"></textarea>
    <p class="wsu-field__error" id="p-reason-error">
      <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-circle-alert"/></svg>
      Tell us why you need this override.
    </p>
  </div>
</div>`,
    code: {
      html: `<div class="wsu-field">
  <label class="wsu-field__label" for="course">Course number
    <span class="wsu-field__required">(required)</span></label>

  <p class="wsu-field__hint" id="course-hint">Subject and catalog number, for example CSC 2110.</p>

  <input class="wsu-input" id="course" name="course" required
         autocomplete="off" aria-describedby="course-hint">
</div>

<!-- With an error -->
<div class="wsu-field">
  <label class="wsu-field__label" for="reason">Reason</label>
  <textarea class="wsu-textarea" id="reason" name="reason"
            aria-invalid="true" aria-describedby="reason-error"></textarea>
  <p class="wsu-field__error" id="reason-error">
    <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-circle-alert"/></svg>
    Tell us why you need this override.
  </p>
</div>`,
      blade: `{{-- The error is read from the validation error bag automatically --}}
<x-wsu::form.input
    name="course"
    label="Course number"
    hint="Subject and catalog number, for example CSC 2110."
    autocomplete="off"
    required />

<x-wsu::form.textarea name="reason" label="Reason" required />`,
      vue: `<Input
  v-model="form.course"
  name="course"
  label="Course number"
  hint="Subject and catalog number, for example CSC 2110."
  autocomplete="off"
  required
/>

<!-- Inertia errors are picked up from provideFormErrors, or passed directly -->
<Textarea v-model="form.reason" name="reason" label="Reason" :error="form.errors.reason" required />`,
    },
    props: {
      blade: [
        ['name', 'required', 'Also the default id, and the key looked up in the error bag.'],
        ['label', 'null', 'Rendered as a real label.'],
        ['hint', 'null', 'Above the control, wired with aria-describedby.'],
        ['error', 'the error bag', 'Pass a string to override.'],
        ['required', 'false', 'Adds the required attribute and the "(required)" text.'],
        ['bag', "'default'", 'Named error bag.'],
      ],
      vue: [
        ['modelValue', "String or Number, ''", 'v-model.'],
        ['label / hint / error', "String, ''", 'error sets aria-invalid and renders the message.'],
        ['type', "String, 'text'", 'Any input type.'],
        ['autocomplete', 'String, undefined', 'Deliberately not defaulted (1.3.5).'],
        ['required / disabled', 'Boolean, false', 'Reflected on the control.'],
      ],
    },
  },

  {
    slug: 'select',
    name: 'Select',
    title: 'Select',
    group: 'forms',
    summary: 'A native select with the same label, hint and error wiring as every other field.',
    notes: [
      'Native, not a custom listbox. The platform control gets keyboard behavior, type-ahead, mobile pickers and forced-colors support for free, and none of them survive a rebuild in divs.',
      'The placeholder option is disabled and has an empty value, so it cannot be submitted as an answer.',
    ],
    a11y: ['A label element with for (1.3.1).', 'aria-invalid and aria-describedby on error (3.3.1).'],
    preview: `<div class="wsu-field" style="max-inline-size:26rem">
  <label class="wsu-field__label" for="p-term">Term</label>
  <select class="wsu-select" id="p-term" name="term">
    <option value="" disabled>Choose a term</option>
    <option>Winter 2027</option>
    <option>Spring/Summer 2027</option>
    <option>Fall 2027</option>
  </select>
</div>`,
    code: {
      html: `<div class="wsu-field">
  <label class="wsu-field__label" for="term">Term</label>
  <select class="wsu-select" id="term" name="term">
    <option value="" disabled selected>Choose a term</option>
    <option>Winter 2027</option>
    <option>Fall 2027</option>
  </select>
</div>`,
      blade: `<x-wsu::form.select
    name="term"
    label="Term"
    placeholder="Choose a term"
    :options="['Winter 2027', 'Fall 2027']" />`,
      vue: `<Select
  v-model="form.term"
  name="term"
  label="Term"
  placeholder="Choose a term"
  :options="['Winter 2027', 'Fall 2027']"
/>`,
    },
    props: {
      blade: [
        ['name', 'required', 'Also the id and error-bag key.'],
        ['options', '[]', 'Values, or value and label pairs.'],
        ['placeholder', 'null', 'Disabled first option.'],
        ['multiple', 'false', 'Native multiple select.'],
      ],
      vue: [
        ['modelValue', "String or Number, ''", 'v-model.'],
        ['options', 'Array, []', '[{ value, label }] or plain strings.'],
        ['placeholder', "String, ''", 'Disabled first option.'],
      ],
    },
  },

  {
    slug: 'checkbox',
    name: 'Checkbox',
    title: 'Checkbox and radio',
    group: 'forms',
    summary: 'Native controls, with the label wrapping the input so the whole thing is a target.',
    notes: [
      'The label wraps the control, so the text is part of the click target rather than a separate 16px box next to it.',
      'A radio set is a fieldset with a legend. Without it a screen reader user hears the options and not the question.',
      'The fieldset carries an id and tabindex="-1" of its own, the same as the field it groups. A radio question is answered or not as a whole, so when an error summary links at it, the link has to land on the fieldset, and a fieldset only takes focus when something has given it a negative tabindex first.',
      'The control keeps its native appearance under forced colors, which is why the styling is an accent-color and a focus ring rather than a hidden input and a drawn box.',
    ],
    a11y: [
      'Group of radios wrapped in fieldset with legend (1.3.1, 3.3.2).',
      'The whole label is the target, which is what gets it past 44px (2.5.5).',
      'fieldset id and tabindex="-1" so an error summary entry can move focus to the group rather than only scroll to it (2.4.3, 3.3.1).',
    ],
    preview: `<div style="display:grid;gap:1rem;max-inline-size:26rem">
  <label class="wsu-checkbox">
    <input type="checkbox" id="p-advisor" name="advisor">
    <span>I have spoken with my advisor</span>
  </label>

  <fieldset class="wsu-field" id="p-delivery" tabindex="-1">
    <legend class="wsu-field__label">Delivery</legend>
    <label class="wsu-radio"><input type="radio" name="p-delivery" value="in-person" checked><span>In person</span></label>
    <label class="wsu-radio"><input type="radio" name="p-delivery" value="online"><span>Online</span></label>
    <label class="wsu-radio"><input type="radio" name="p-delivery" value="hybrid"><span>Hybrid</span></label>
  </fieldset>
</div>`,
    code: {
      html: `<label class="wsu-checkbox">
  <input type="checkbox" id="advisor" name="advisor">
  <span>I have spoken with my advisor</span>
</label>

<fieldset class="wsu-field" id="delivery" tabindex="-1">
  <legend class="wsu-field__label">Delivery</legend>
  <label class="wsu-radio"><input type="radio" name="delivery" value="in-person"><span>In person</span></label>
  <label class="wsu-radio"><input type="radio" name="delivery" value="online"><span>Online</span></label>
</fieldset>`,
      blade: `<x-wsu::form.checkbox name="advisor" label="I have spoken with my advisor" />

<x-wsu::form.radio
    name="delivery"
    label="Delivery"
    :options="['in-person' => 'In person', 'online' => 'Online', 'hybrid' => 'Hybrid']" />`,
      vue: `<Checkbox v-model="form.advisor" name="advisor" label="I have spoken with my advisor" />

<RadioGroup
  v-model="form.delivery"
  name="delivery"
  label="Delivery"
  :options="[
    { value: 'in-person', label: 'In person' },
    { value: 'online', label: 'Online' },
    { value: 'hybrid', label: 'Hybrid' },
  ]"
/>`,
    },
    props: {
      blade: [
        ['name', 'required', 'Also the id and error-bag key.'],
        ['value / falseValue', "'1' / '0'", 'falseValue renders the hidden input, so an unchecked box still submits.'],
        ['checked', 'old input', 'Falls back to the old input value on a failed submit.'],
      ],
      vue: [
        ['modelValue', 'Boolean or Array, false', 'An array collects several checkboxes into one model.'],
        ['value', 'String, Number or Boolean, true', 'Only meaningful when modelValue is an array.'],
        ['RadioGroup options', 'Array, []', '[{ value, label }] or plain strings.'],
      ],
    },
  },

  {
    slug: 'error-summary',
    name: 'ErrorSummary',
    title: 'Error summary',
    group: 'forms',
    summary: 'One list at the top of a failed form, each entry linking to the field that failed.',
    notes: [
      'On a long form, per-field errors alone mean a keyboard or screen reader user has to walk the whole form to find out what went wrong. The summary says it once, at the top, with a link straight to each control.',
      'It takes focus when it appears. That is what makes the errors reach a screen reader user who has just submitted, without needing an assertive live region that would interrupt them mid-sentence.',
      'When autofocus is turned off it falls back to role="alert", so the errors are still announced.',
      'For a radio group the target is the fieldset, not one of the radios inside it. The failure is "you did not answer", which belongs to the question rather than to any single option, so the fieldset carries the id the link points at and a tabindex="-1" of its own; without it, following the link scrolls the group into view and leaves focus on the body.',
    ],
    a11y: [
      'Focused on appearance, with tabindex="-1" (3.3.1).',
      'Each entry is a real link to the control id, which is the fieldset itself for a radio group (2.4.4).',
      'A heading, so it appears in the outline.',
    ],
    preview: `<div class="wsu-error-summary" tabindex="-1" role="alert" style="max-inline-size:30rem">
  <h2>There is a problem</h2>
  <ul class="wsu-error-summary__list">
    <li><a href="#p-course">Enter a course number</a></li>
    <li><a href="#p-reason">Tell us why you need this override</a></li>
  </ul>
</div>`,
    code: {
      html: `<div class="wsu-error-summary" tabindex="-1" role="alert">
  <h2>There is a problem</h2>
  <ul class="wsu-error-summary__list">
    <li><a href="#course">Enter a course number</a></li>
    <li><a href="#reason">Tell us why you need this override</a></li>
  </ul>
</div>`,
      blade: `{{-- Reads the validation error bag. Renders nothing when it is empty. --}}
<x-wsu::form.error-summary />`,
      vue: `<ErrorSummary :errors="form.errors" />`,
    },
    props: {
      blade: [['errors', 'the error bag', 'Pass an array to override.'], ['bag', "'default'", 'Named error bag.'], ['title', "'There is a problem'", 'The heading.']],
      vue: [
        ['errors', 'Object, null', 'Any Laravel or Inertia error shape.'],
        ['title / titleLevel', "String / Number, 2", 'The heading.'],
        ['idFor', 'Function, identity', 'Maps a field name to the id of its control.'],
        ['autofocus', 'Boolean, true', 'Takes focus on appearance. Falls back to role="alert" when off.'],
      ],
    },
  },
]

export const bySlug = Object.fromEntries(components.map((c) => [c.slug, c]))

/** Sidebar and index groupings, in the order defined above. */
export function grouped() {
  return GROUPS.map((group) => ({
    ...group,
    items: components.filter((c) => c.group === group.id),
  })).filter((group) => group.items.length > 0)
}
