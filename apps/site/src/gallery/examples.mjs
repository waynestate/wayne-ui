/**
 * The gallery source. One entry per component, one example per entry.
 *
 * Read this before adding anything, because the shape is doing more work than
 * it looks like it is.
 *
 * `vue` is the ONLY authored markup. It is not a code sample that sits next to
 * a preview; it IS the preview. scripts/generate-gallery.mjs compiles it
 * against the real `@waynestate/wayne-ui-vue` build and server-renders it, and
 * that render becomes the HTML tab. The page then mounts the same string in
 * the browser, so the live component, the Vue tab and the HTML tab are three
 * views of one thing and cannot disagree with each other.
 *
 * `blade` is the second authored string, because the Blade components are a
 * separate implementation and no amount of cleverness can derive one from the
 * other. It is not trusted either: the generator renders it through a real
 * Blade compiler and fails the build if the set of `wsu-*` classes it emits
 * differs from the set the Vue path emits. That is the assertion that catches
 * the drift worth catching, which is a component quietly losing an attribute
 * on one path only.
 *
 * Every class either path emits is checked against contract/markup-contract.json
 * and packages/css/dist/wayne-ui.css. A class nothing defines fails the build.
 *
 * Fields:
 *   slug      URL fragment and anchor id
 *   name      the Vue component name
 *   group     chrome | content | forms | feedback
 *   summary   one sentence, present tense, no adjectives worth arguing about
 *   contract  the class this component owns, as it appears in the contract
 *   a11y      what the component does that a hand-rolled version would not
 *   vue       the authored template. Compiled, server-rendered and mounted.
 *   blade     the Blade equivalent, rendered and class-compared. null when the
 *             Blade path has no equivalent, with `bladeNote` saying why.
 *   data      reactive state the template needs
 *   preview   inline (default) | frame | none
 *             frame renders in an isolated document, for page-level chrome
 *             whose positioning is meaningless inside a box.
 */

export const GROUPS = [
  {
    id: 'chrome',
    title: 'Chrome',
    lede: 'The page frame. These are the parts an application gets for free and should never rebuild.',
  },
  {
    id: 'content',
    title: 'Content',
    lede: 'What goes inside main. Records, figures, and the controls that act on them.',
  },
  {
    id: 'forms',
    title: 'Forms',
    lede: 'Every control carries its own label, hint, error and aria-describedby wiring. There is no path through these that produces an unlabeled field.',
  },
  {
    id: 'feedback',
    title: 'Feedback',
    lede: 'Telling the user what happened. Meaning is never carried by color alone.',
  },
]

export const EXAMPLES = [
  /* ============================================================== chrome */
  {
    slug: 'app-shell',
    name: 'AppShell',
    group: 'chrome',
    contract: 'wsu-shell',
    preview: 'frame',
    summary:
      'The page frame: bar, body, footer, in a four-row grid so a short page still puts its footer at the bottom of the viewport.',
    a11y: [
      'main carries tabindex="-1", so the skip link moves focus rather than only scrolling.',
      'No magic offset. 1.x compensated for a fixed navbar with body { margin-top: 50px }, which breaks the moment the bar wraps or text is enlarged.',
    ],
    vue: `<AppShell>
  <template #bar>
    <AppBar title="Course Registration" mark="/assets/wayne-ui/marks/wsu-shield.svg" :nav="nav" />
  </template>
  <template #sidebar>
    <Sidebar label="Sections">
      <SidebarNav heading="Registration" :items="items" />
    </Sidebar>
  </template>
  <PageHeader title="Select courses" subtitle="Winter 2027" />
  <template #footer>
    <Footer :links="links" />
  </template>
</AppShell>`,
    blade: `<x-wsu::app-shell title="Course Registration" :nav="$nav" :sidebar-items="$items">
    <x-wsu::page-header title="Select courses" subtitle="Winter 2027" />
</x-wsu::app-shell>`,
    bladeCompare: false,
    bladeNote:
      'The Blade shell renders a whole document, head included, so its class inventory is a superset of the Vue fragment rather than a match. It is rendered here, not transcribed.',
    data: {
      nav: [{ label: 'Term', href: '#', current: true }, { label: 'Catalog', href: '#' }],
      items: [
        { label: 'Select courses', href: '#', icon: 'clipboard-list', current: true },
        { label: 'My schedule', href: '#', icon: 'calendar' },
      ],
      links: [{ label: 'wayne.edu', href: 'https://wayne.edu/' }],
    },
    bladeData: {
      nav: [{ label: 'Term', href: '#', current: true }, { label: 'Catalog', href: '#' }],
      items: [
        { label: 'Select courses', href: '#', icon: 'clipboard-list', current: true },
        { label: 'My schedule', href: '#', icon: 'calendar' },
      ],
    },
  },
  {
    slug: 'app-bar',
    name: 'AppBar',
    group: 'chrome',
    contract: 'wsu-app-bar',
    preview: 'frame',
    summary:
      'One bar, not three. The shield says Wayne State, the title says which tool, and the rest of the bar belongs to the application.',
    a11y: [
      'Controls in the bar are 36px rather than the 44px used everywhere else. That clears WCAG 2.5.8 AA by half again and does not meet 2.5.5 AAA. The bar is on screen on every page and never scrolls away, so the density is worth more there than the extra eight pixels. The exception is carried by its own token, so it is one value to find and one to change.',
      'The theme button renders aria-label and aria-pressed before the module runs, so it is never briefly an unnamed icon button.',
    ],
    vue: `<AppBar
  title="Course Registration"
  mark="/assets/wayne-ui/marks/wsu-shield.svg"
  :nav="nav"
  search
  search-placeholder="Search courses, students, sections"
  user="ee6515"
/>`,
    blade: `<x-wsu::app-bar brand="Course Registration" :nav="$nav" search user="ee6515" />`,
    data: {
      nav: [
        { label: 'Term', href: '#', current: true },
        { label: 'Catalog', href: '#' },
        { label: 'Advising', href: '#' },
      ],
    },
    bladeData: {
      nav: [
        { label: 'Term', href: '#', current: true },
        { label: 'Catalog', href: '#' },
        { label: 'Advising', href: '#' },
      ],
    },
  },
  {
    slug: 'app-search',
    name: 'AppSearch',
    group: 'chrome',
    contract: 'wsu-app-bar__search',
    summary:
      'Application search. Searches the application’s own records, which is a different job from the wayne.edu box in the official masthead.',
    a11y: [
      'The Command or Control plus K hint is a visually hidden sentence as well as a kbd element, because a kbd containing a glyph is announced as that glyph.',
      'The expandable variant keeps the field in the DOM and in the tab order; it grows rather than appearing, so the icon and the field read as one control.',
    ],
    vue: `<AppSearch
  label="Search courses and students"
  placeholder="Search courses, students, sections"
  action="/search"
  hotkey
/>`,
    blade: `<x-wsu::app-search label="Search courses and students" placeholder="Search courses, students, sections" action="/search" hotkey />`,
  },
  {
    slug: 'sidebar',
    name: 'Sidebar',
    group: 'chrome',
    contract: 'wsu-sidebar',
    preview: 'frame',
    summary:
      'Section navigation. Docked above 768px, an overlay drawer below it, and genuinely absent from the tab order when closed.',
    a11y: [
      'Closed means display: none, not a transform off-screen. A transformed drawer keeps its links focusable, which is a 2.4.3 failure that is invisible to a mouse.',
      'The label is "Sections" or "Filters" rather than "Navigation", because a screen reader already announces the role and "Navigation navigation" is what the obvious label produces.',
    ],
    /**
     * Below 768px this frame is genuinely empty: display: none is the whole
     * point of a closed drawer (see the a11y note above), and there is no
     * trigger in this preview to open it, because the trigger is AppBar's,
     * not the sidebar's own. Faking one here would demo a control the
     * component does not have. Saying so beats a silent blank box for anyone
     * reading this page on a narrow screen, where the box really is empty.
     */
    previewNote:
      'Below 768px this box is empty on purpose: the sidebar is a closed drawer, and the button that opens it lives in AppBar, not here. See the two together in the AppShell example above.',
    vue: `<Sidebar label="Sections">
  <SidebarNav heading="Registration" :items="registration" />
  <SidebarNav heading="Records" :items="records" />
</Sidebar>`,
    blade: `<x-wsu::sidebar label="Sections" :items="$items" />`,
    bladeCompare: false,
    bladeNote:
      'The Blade sidebar takes a single items array and renders the headings from it, so the two paths reach the same markup from different inputs.',
    data: {
      registration: [
        { label: 'Select courses', href: '#', icon: 'clipboard-list', current: true },
        { label: 'My schedule', href: '#', icon: 'calendar' },
        { label: 'Course catalog', href: '#', icon: 'book-open' },
      ],
      records: [
        { label: 'Degree progress', href: '#', icon: 'graduation-cap' },
        { label: 'Transcripts', href: '#', icon: 'file-text' },
      ],
    },
    bladeData: {
      items: [
        {
          heading: 'Registration',
          items: [
            { label: 'Select courses', href: '#', icon: 'clipboard-list', current: true },
            { label: 'My schedule', href: '#', icon: 'calendar' },
          ],
        },
      ],
    },
  },
  {
    slug: 'sidebar-nav',
    name: 'SidebarNav',
    group: 'chrome',
    contract: 'wsu-sidebar__list',
    preview: 'frame',
    summary: 'A labeled group of sidebar links, with one level of nesting.',
    a11y: [
      'The current page is aria-current="page", and the stylesheet keys its highlight off that attribute. The visible state and the announced state are the same fact, so they cannot drift.',
      '1.x emitted class="active" and nothing else, so the current page was conveyed by color alone. That is a 1.4.1 failure, and it is why this emits aria-current instead: the styling keys off the accessible state, so the two cannot drift apart.',
    ],
    vue: `<SidebarNav heading="Registration" :items="items" />`,
    blade: `<x-wsu::sidebar-nav :items="$items" />`,
    bladeCompare: false,
    bladeNote: 'The Blade partial renders the list; the heading is emitted by the sidebar wrapper.',
    data: {
      items: [
        { label: 'Select courses', href: '#', icon: 'clipboard-list', current: true },
        { label: 'My schedule', href: '#', icon: 'calendar' },
        { label: 'Course catalog', href: '#', icon: 'book-open' },
      ],
    },
    bladeData: {
      items: [
        { label: 'Select courses', href: '#', icon: 'clipboard-list', current: true },
        { label: 'My schedule', href: '#', icon: 'calendar' },
      ],
    },
  },
  {
    slug: 'breadcrumbs',
    name: 'Breadcrumbs',
    group: 'chrome',
    contract: 'wsu-breadcrumbs',
    /**
     * Isolated for the same reason app-shell and sidebar are: page-level
     * chrome whose meaning depends on being the page's own landmark. Inline,
     * this nav and the showcase page's own trail are both labeled
     * "Breadcrumb", so a reader crossing the accessibility tree meets two
     * landmarks with the same role and the same name and cannot tell them
     * apart. It was the only axe violation on the whole showcase, and
     * precisely because it was the one chrome entry left inline: any future
     * entry whose preview renders a nav, a form or an aside needs the same
     * treatment, not just the ones that happen to look like a page frame.
     */
    preview: 'frame',
    summary: 'Where this page sits. The last entry is the current page and is not a link.',
    a11y: [
      'The nav is labeled "Breadcrumb", the list is an ol, and the current page is a span with aria-current="page" rather than a link to itself.',
      'Separators are aria-hidden, so the trail is not read as "Home chevron right Registration".',
    ],
    vue: `<Breadcrumbs :items="items" />`,
    blade: `<x-wsu::breadcrumbs :crumbs="$crumbs" />`,
    data: {
      items: [
        { label: 'Home', href: '#' },
        { label: 'Registration', href: '#' },
        { label: 'Select courses' },
      ],
    },
    bladeData: {
      crumbs: [
        { label: 'Home', url: '#' },
        { label: 'Registration', url: '#' },
        { label: 'Select courses', url: null },
      ],
    },
  },
  {
    slug: 'page-header',
    name: 'PageHeader',
    group: 'chrome',
    contract: 'wsu-page-header',
    summary: 'The page title, a subtitle, and the actions that apply to the whole page.',
    a11y: [
      'The heading level is a prop. A card grid under an h1 needs h2s, and hardcoding one would make the outline wrong on most pages that use more than one. This page is itself such a page: it already has an h1, so the sample below asks for an h2, which is also why it is shown at level 2 rather than the level 1 most applications will actually use.',
    ],
    vue: `<PageHeader title="Select courses" subtitle="Winter 2027, registration closes 8 November" :level="2">
  <template #actions>
    <Button variant="outline"><Icon name="download" /> Export</Button>
    <Button variant="primary"><Icon name="plus" /> Add course</Button>
  </template>
</PageHeader>`,
    blade: `<x-wsu::page-header title="Select courses" subtitle="Winter 2027, registration closes 8 November" :level="2">
    <x-slot:actions>
        <x-wsu::button variant="outline" icon="download">Export</x-wsu::button>
        <x-wsu::button variant="primary" icon="plus">Add course</x-wsu::button>
    </x-slot:actions>
</x-wsu::page-header>`,
  },
  {
    slug: 'skip-link',
    name: 'SkipLink',
    group: 'chrome',
    contract: 'wsu-skip-link',
    summary: 'The first thing in the tab order. Visible only once focused.',
    a11y: [
      'WCAG 2.4.1. It targets an element with tabindex="-1", so it moves focus rather than only scrolling. A skip link that scrolls but does not focus leaves the next Tab back at the top of the page.',
      'Press Tab on this page to see it.',
    ],
    vue: `<SkipLink target="main">Skip to main content</SkipLink>`,
    blade: `<x-wsu::skip-link target="main">Skip to main content</x-wsu::skip-link>`,
  },
  {
    slug: 'env-ribbon',
    name: 'EnvRibbon',
    group: 'chrome',
    contract: 'wsu-env-ribbon',
    summary: 'A strip saying this is not production. Hidden automatically when it is.',
    a11y: [
      '1.x signaled staging by turning the whole navigation bar maroon, which is information by color alone. The strip keeps the color as a familiar cue and says what it means in words.',
      'role="status", so it is announced without interrupting.',
    ],
    vue: `<EnvRibbon environment="staging" label="Staging. Data here is not real" />`,
    blade: `<x-wsu::env-ribbon label="Staging. Data here is not real" :when="true" />`,
  },
  {
    slug: 'footer',
    name: 'Footer',
    group: 'chrome',
    contract: 'wsu-footer',
    summary: 'The internal application footer. Warrior Strong, the links a tool owes its users, and a copyright line.',
    a11y: [
      'The stylesheet draws Warrior Strong into .wsu-footer__mark as a background image and swaps to the reverse file in the dark theme, so the mark is never the wrong variant for the surface behind it.',
      'The mark prop puts an img of one fixed variant inside that element, which lands the green mark on top of the themed one. The sample uses the mark slot instead, and puts the accessible name in visually hidden text, because the element the stylesheet draws into carries no role or label of its own.',
    ],
    vue: `<Footer :links="links">
  <template #mark><span class="wsu-sr-only">Warrior Strong</span></template>
</Footer>`,
    blade: `<x-wsu::footer :links="$links" />`,
    bladeNote:
      'Three spellings of one mark. Blade draws it by default; Vue draws it only when the mark slot or prop is used; the static template writes the element itself with role="img" and aria-label. The class inventory matches, which is all the contract records, and the accessible name does not.',
    bladeCompare: false,
    data: {
      links: [
        { label: 'wayne.edu', href: 'https://wayne.edu/' },
        { label: 'Help Desk', href: 'https://tech.wayne.edu/' },
        { label: 'Accessibility', href: 'https://wayne.edu/accessibility/' },
        { label: 'Privacy and University Policies', href: 'https://wayne.edu/policies' },
      ],
    },
    bladeData: {
      links: [
        { label: 'wayne.edu', url: 'https://wayne.edu/' },
        { label: 'Help Desk', url: 'https://tech.wayne.edu/' },
        { label: 'Accessibility', url: 'https://wayne.edu/accessibility/' },
        { label: 'Privacy and University Policies', url: 'https://wayne.edu/policies' },
      ],
    },
  },
  {
    slug: 'masthead',
    name: 'Masthead',
    group: 'chrome',
    contract: 'wsu-masthead',
    preview: 'frame',
    summary:
      'WayneUI’s own masthead, for a public page that wants university identity without the full official chrome.',
    a11y: [
      'The search field and its submit button are one seated control. The wrapper owns the focus ring and draws it on :focus-within, because that is the control the user perceives.',
      'The wordmark is an img, not a mask, so it keeps its own colors and does not inherit the chrome text color. The masthead background is brand green in both themes, so this is the one place the reverse wordmark is the correct file and the standard one is nearly invisible.',
    ],
    vue: `<Masthead wordmark="/assets/wayne-ui/marks/wsu-wordmark-reverse.svg" :links="links" search />`,
    blade: `<x-wsu::masthead variant="wsu" :links="$links" search />`,
    bladeCompare: false,
    bladeNote:
      'The Blade masthead defaults to the official wayne.edu markup; variant="wsu" selects the WayneUI one.',
    data: {
      links: [
        { label: 'Academica', href: 'https://academica.aws.wayne.edu/' },
        { label: 'Help Desk', href: 'https://tech.wayne.edu/' },
      ],
    },
    bladeData: {
      links: [
        { label: 'Academica', url: 'https://academica.aws.wayne.edu/' },
        { label: 'Help Desk', url: 'https://tech.wayne.edu/' },
      ],
    },
  },
  {
    slug: 'official-header',
    name: 'OfficialHeader',
    group: 'chrome',
    contract: 'wsu-masthead',
    preview: 'none',
    summary:
      'The real wayne.edu masthead, rendered from @waynestate/wsuheader. Never copied into a view.',
    a11y: [
      'This is the component wayne.edu itself renders. WayneUI does not restyle it; packages/css/src/adapters/official.css only seats it next to WayneUI and is additive.',
      '1.x carried a 2017 paste of this markup that still contained an Internet Explorer 9 filter, and never re-synced. It is a dependency now rather than a copy, so it updates when the university updates it and cannot silently rot again.',
    ],
    previewNote:
      'Rendered live in the template gallery, on the publicly accessible template. It is a whole-page component and there is nothing honest to show in a box.',
    vue: `<OfficialHeader />`,
    blade: `<x-wsu::masthead variant="official" />`,
    bladeCompare: false,
    bladeNote: 'Both paths emit the vendored markup from @waynestate/wsuheader.',
  },
  {
    slug: 'official-footer',
    name: 'OfficialFooter',
    group: 'chrome',
    contract: 'wsu-university-footer',
    preview: 'none',
    summary: 'The real wayne.edu footer, rendered from @waynestate/wsufooter.',
    a11y: [
      '1.x had no university footer at all, so public-facing sites carried branding at the top and nothing at the bottom.',
    ],
    previewNote: 'Rendered live in the template gallery, on the publicly accessible template.',
    vue: `<OfficialFooter />`,
    blade: `<x-wsu::university-footer variant="official" />`,
    bladeCompare: false,
    bladeNote: 'Both paths emit the vendored markup from @waynestate/wsufooter.',
  },
  {
    slug: 'university-footer',
    name: 'UniversityFooter',
    group: 'chrome',
    contract: 'wsu-university-footer',
    preview: 'frame',
    summary:
      'WayneUI’s own university footer, with the legal links a public university page is expected to carry.',
    a11y: [
      'Accessibility and the combined privacy and policies page are defaulted rather than left to each application, because "we forgot the accessibility link" should not be a mistake anyone can make by omission.',
    ],
    vue: `<UniversityFooter
  mark="/assets/wayne-ui/marks/wsu-wordmark-reverse.svg"
  :address="address"
  :columns="columns"
/>`,
    blade: `<x-wsu::university-footer variant="wsu" :address="$address" :columns="$columns" />`,
    bladeCompare: false,
    bladeNote: 'The Blade footer defaults to the official markup; variant="wsu" selects this one.',
    data: {
      address: ['5057 Woodward Avenue', 'Detroit, MI 48202'],
      columns: [
        {
          heading: 'Applications',
          links: [
            { label: 'Academica', href: 'https://academica.aws.wayne.edu/' },
            { label: 'Canvas', href: 'https://canvas.wayne.edu/' },
          ],
        },
      ],
    },
    bladeData: {
      address: ['5057 Woodward Avenue', 'Detroit, MI 48202'],
      columns: [
        {
          heading: 'Applications',
          links: [
            { label: 'Academica', url: 'https://academica.aws.wayne.edu/' },
            { label: 'Canvas', url: 'https://canvas.wayne.edu/' },
          ],
        },
      ],
    },
  },
  {
    slug: 'icon',
    name: 'Icon',
    group: 'chrome',
    contract: 'wsu-icon',
    summary:
      'One symbol from the WayneUI sprite. 32 Lucide icons, subset to what the components use, served as one file.',
    a11y: [
      'Decorative by default. An icon beside its own label, announced as well, gives a screen reader user the same word twice, so a name has to be asked for rather than opted out of.',
      'With a label it becomes role="img" with a title element. The role is required, because an svg without one is skipped entirely by some browser and screen reader pairings.',
      'Font Awesome 4.7 in 1.x drew icons with a pseudo-element on an empty i, which is content that some screen readers read as a garbage character and some ignore.',
    ],
    vue: `<Icon name="graduation-cap" label="Degree progress" />
<Icon name="calendar" />
<Icon name="triangle-alert" />
<Icon name="search" />`,
    blade: `<x-wsu::icon name="graduation-cap" label="Degree progress" />
<x-wsu::icon name="calendar" />
<x-wsu::icon name="triangle-alert" />
<x-wsu::icon name="search" />`,
  },

  /* ============================================================= content */
  {
    slug: 'button',
    name: 'Button',
    group: 'content',
    contract: 'wsu-btn',
    summary: 'A button, or a link that looks like one. The element follows the job, not the paint.',
    a11y: [
      '"Goes somewhere" and "does something" are different controls. A link answers Enter and offers a context menu, a button answers Space, so as="a" changes the element rather than only the class.',
      'A disabled link uses aria-disabled and drops its href, and stays focusable on purpose. A control that leaves the tab order when it becomes unavailable is one a keyboard user cannot find again to ask why.',
      'An icon-only button takes its name from the label prop. There is no path through the component that produces an unnamed control.',
      'Minimum target 44px, applied as min-block-size and min-inline-size so buttons still grow with their content. WCAG 2.5.5 AAA asks for 44; 2.5.8 AA asks for 24.',
    ],
    vue: `<Button variant="primary">Add course</Button>
<Button variant="accent">Accent</Button>
<Button variant="outline">Export</Button>
<Button variant="ghost">Cancel</Button>
<Button variant="danger">Drop course</Button>
<Button variant="primary" disabled>Disabled</Button>
<Button variant="primary" loading>Submitting</Button>
<Button variant="outline" icon label="Edit this record"><Icon name="pencil" /></Button>
<Button variant="primary" as="a" href="#button">A link, painted as a button</Button>`,
    blade: `<x-wsu::button variant="primary">Add course</x-wsu::button>
<x-wsu::button variant="accent">Accent</x-wsu::button>
<x-wsu::button variant="outline">Export</x-wsu::button>
<x-wsu::button variant="ghost">Cancel</x-wsu::button>
<x-wsu::button variant="danger">Drop course</x-wsu::button>
<x-wsu::button variant="primary" disabled>Disabled</x-wsu::button>
<x-wsu::button variant="primary" icon="loader-circle">Submitting</x-wsu::button>
<x-wsu::button variant="outline" icon="pencil" icon-only label="Edit this record" />
<x-wsu::button variant="primary" href="#button">A link, painted as a button</x-wsu::button>`,
  },
  {
    slug: 'badge',
    name: 'Badge',
    group: 'content',
    contract: 'wsu-badge',
    summary: 'A small status chip. The word inside is the status; the color reinforces it.',
    a11y: [
      'A badge whose content is a colored dot with no text is not something this component can produce, which is the point (1.4.1).',
      'Not a live region. A badge that updates in place and needs announcing belongs in an Alert.',
    ],
    vue: `<Badge variant="neutral">Neutral</Badge>
<Badge variant="brand">Brand</Badge>
<Badge variant="accent">Waitlist</Badge>
<Badge variant="success">Open</Badge>
<Badge variant="danger">Closed</Badge>`,
    blade: `<x-wsu::badge variant="neutral">Neutral</x-wsu::badge>
<x-wsu::badge variant="brand">Brand</x-wsu::badge>
<x-wsu::badge variant="accent">Waitlist</x-wsu::badge>
<x-wsu::badge variant="success">Open</x-wsu::badge>
<x-wsu::badge variant="danger">Closed</x-wsu::badge>`,
  },
  {
    slug: 'status-dot',
    name: 'StatusDot',
    group: 'content',
    contract: 'wsu-status-dot',
    summary: 'A colored dot with a text label beside it, the same division of labor as a badge.',
    a11y: [
      'The dot is generated markup, aria-hidden and never a slot, so there is no way to render one with no label and no way for the status to be carried by color alone (1.4.1).',
    ],
    vue: `<StatusDot variant="success">Registration open</StatusDot>
<StatusDot variant="danger">Registration closed</StatusDot>
<StatusDot variant="neutral">Not yet open</StatusDot>`,
    blade: `<x-wsu::status-dot variant="success">Registration open</x-wsu::status-dot>
<x-wsu::status-dot variant="danger">Registration closed</x-wsu::status-dot>
<x-wsu::status-dot variant="neutral">Not yet open</x-wsu::status-dot>`,
  },
  {
    slug: 'kbd',
    name: 'Kbd',
    group: 'content',
    contract: 'wsu-kbd',
    summary: 'A literal key or shortcut. Styled, not interactive.',
    a11y: [
      '<kbd> already carries the right semantics; this component renders real, readable content and is never aria-hidden. The app bar\'s own hotkey glyph is a different, decorative use styled the same way without being this component, because the two have opposite accessibility requirements and the markup contract records each separately.',
    ],
    vue: `<p>Press <Kbd>Esc</Kbd> to close an open drawer or dialog.</p>`,
    blade: `<p>Press <x-wsu::kbd>Esc</x-wsu::kbd> to close an open drawer or dialog.</p>`,
  },
  {
    slug: 'loading',
    name: 'Loading',
    group: 'content',
    contract: 'wsu-loading',
    summary: 'An in-progress marker with a text label beside it.',
    a11y: [
      'The spinner is decorative and aria-hidden; the word is what tells anyone, sighted or not, what is happening (1.4.1). role="status" makes the whole thing a polite live region, so replacing the label is announced without moving focus.',
    ],
    vue: `<Loading label="Saving changes…" />`,
    blade: `<x-wsu::loading label="Saving changes…" />`,
  },
  {
    slug: 'avatar',
    name: 'Avatar',
    group: 'content',
    contract: 'wsu-avatar',
    summary: 'A person, as a photo or as initials.',
    a11y: [
      'Always named, never decorative: name is required. A photo carries it in alt; initials carry it in aria-label on the avatar itself, because two capital letters read aloud as two letters are not the name they stand for.',
    ],
    vue: `<Avatar name="Jane Rivera" size="sm" />`,
    blade: `<x-wsu::avatar name="Jane Rivera" size="sm" />`,
  },
  {
    slug: 'timeline',
    name: 'Timeline',
    group: 'content',
    contract: 'wsu-timeline',
    summary: 'A sequence of dated events, read as one history.',
    a11y: [
      'An ordered list, because the order is the information: reordering these entries changes what happened when (1.3.2). The marker dot is decorative and aria-hidden; the date and title beside it carry everything it stands for.',
    ],
    vue: `<Timeline :items="[
  { time: 'Jan 11', datetime: '2027-01-11', title: 'First day of class' },
  { time: 'Apr 26', datetime: '2027-04-26', title: 'Final exam' },
]" />`,
    blade: `<x-wsu::timeline :items="[
    ['time' => 'Jan 11', 'datetime' => '2027-01-11', 'title' => 'First day of class'],
    ['time' => 'Apr 26', 'datetime' => '2027-04-26', 'title' => 'Final exam'],
]" />`,
  },
  {
    slug: 'accordion',
    name: 'Accordion',
    group: 'content',
    contract: 'wsu-accordion',
    summary: 'A set of disclosures, each a native <details>.',
    a11y: [
      'The browser already maintains the open state and exposes <summary> as a button with aria-expanded derived from [open], so this ships no script on any of the four paths.',
    ],
    vue: `<Accordion :items="[
  { id: 'hold', summary: 'Why do I have an advising hold?', open: true },
  { id: 'closed', summary: 'Can I register for a closed section?' },
]">
  <template #hold><p class="wsu-prose">A hold is placed once you register for more than 12 credits.</p></template>
  <template #closed><p class="wsu-prose">Only with an override from the department offering it.</p></template>
</Accordion>`,
    blade: `<x-wsu::accordion :items="[
    ['id' => 'hold', 'summary' => 'Why do I have an advising hold?', 'open' => true],
    ['id' => 'closed', 'summary' => 'Can I register for a closed section?'],
]">
    <x-slot:hold><p class="wsu-prose">A hold is placed once you register for more than 12 credits.</p></x-slot:hold>
    <x-slot:closed><p class="wsu-prose">Only with an override from the department offering it.</p></x-slot:closed>
</x-wsu::accordion>`,
  },
  {
    slug: 'chat',
    name: 'Chat',
    group: 'content',
    contract: 'wsu-chat',
    summary: 'A conversation, read in the order it happened.',
    a11y: [
      'An ordered list, because the sequence is the information (1.3.2), the same reasoning as the timeline. aria-live="polite" sits on the list itself, so an application that appends a message later gets it announced without moving focus.',
      "The speaker's name is always real text in the header, sent or received alike: which side a bubble sits on is a visual convenience, never the only way to tell who is speaking (1.4.1).",
    ],
    vue: `<Chat label="Conversation with your advisor" :items="[
  { id: 1, from: 'received', name: 'Pat Nguyen', time: '9:14 AM', datetime: '2026-11-02T09:14', message: 'Which did you want to do?' },
  { id: 2, from: 'sent', name: 'You', time: '9:20 AM', datetime: '2026-11-02T09:20', message: 'Approve the overload, please.', status: 'Delivered' },
]" />`,
    blade: `<x-wsu::chat label="Conversation with your advisor" :items="[
    ['from' => 'received', 'name' => 'Pat Nguyen', 'time' => '9:14 AM', 'datetime' => '2026-11-02T09:14', 'message' => 'Which did you want to do?'],
    ['from' => 'sent', 'name' => 'You', 'time' => '9:20 AM', 'datetime' => '2026-11-02T09:20', 'message' => 'Approve the overload, please.', 'status' => 'Delivered'],
]" />`,
  },
  {
    slug: 'code-block',
    name: 'CodeBlock',
    group: 'content',
    contract: 'wsu-codeblock',
    summary: 'A block of code with a button that copies it.',
    a11y: [
      'The copy button carries no script of its own; data-wsu-codeblock and data-wsu-codeblock-copy are read by the shared runtime in wayne-ui-css/theme, the same module every consumer path loads. The result is announced through a role="status" region beside the button, since a button whose own text changes while it already has focus is not guaranteed to be re-announced.',
      'The three results are real elements, shown and hidden with the hidden attribute rather than written in by script, so a reader inspecting the DOM sees the same state a screen reader is told about.',
    ],
    vue: `<CodeBlock
  lang="webcal"
  label="calendar subscription link"
  code="webcal://calendar.wayne.edu/registration/ee6515.ics"
/>`,
    blade: `<x-wsu::code-block lang="webcal" label="calendar subscription link"
    code="webcal://calendar.wayne.edu/registration/ee6515.ics" />`,
  },
  {
    slug: 'browser',
    name: 'Browser',
    group: 'content',
    contract: 'wsu-browser',
    summary: 'A browser window around whatever the slot holds: a page, a screenshot, a live embed.',
    a11y: [
      'The whole toolbar is aria-hidden. It only draws the shape of a real one and names nothing the application controls, so hiding it costs nothing: the slot content is what a reader came for and is never touched by this.',
    ],
    vue: `<Browser url="reg.wayne.edu/schedule/share/9f2a1c">
  <div style="inline-size: 100%; box-sizing: border-box; padding: var(--wsu-space-6) var(--wsu-space-4)">
    <p style="margin: 0 0 var(--wsu-space-3); font-weight: var(--wsu-font-weight-bold); font-size: var(--wsu-font-size-lg)">Winter 2027 registration</p>
    <p class="wsu-prose" style="margin: 0 0 var(--wsu-space-3)">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
    <p class="wsu-prose">Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>
  </div>
</Browser>`,
    blade: `<x-wsu::browser url="reg.wayne.edu/schedule/share/9f2a1c">
    <div style="inline-size: 100%; box-sizing: border-box; padding: var(--wsu-space-6) var(--wsu-space-4)">
        <p style="margin: 0 0 var(--wsu-space-3); font-weight: var(--wsu-font-weight-bold); font-size: var(--wsu-font-size-lg)">Winter 2027 registration</p>
        <p class="wsu-prose" style="margin: 0 0 var(--wsu-space-3)">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
        <p class="wsu-prose">Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>
    </div>
</x-wsu::browser>`,
  },
  {
    slug: 'window',
    name: 'Window',
    group: 'content',
    contract: 'wsu-window',
    summary: 'A generic window frame around whatever the slot holds.',
    a11y: [
      'The dots are decoration for the same reason a browser toolbar is, and carry aria-hidden. The title does not: it can genuinely say what the window is, a filename, a session name, so it stays in reading order as real text rather than being hidden with the dots beside it.',
    ],
    vue: `<Window title="Exam prep">
  <div style="inline-size: 100%; box-sizing: border-box; padding: var(--wsu-space-6) var(--wsu-space-4)">
    <p style="margin: 0 0 var(--wsu-space-3); font-weight: var(--wsu-font-weight-bold)">Before the exam</p>
    <div style="display: grid; gap: var(--wsu-space-1); margin-block-end: var(--wsu-space-3)">
      <Checkbox id="wt-task-1" name="task-1" label="Review lecture notes" :model-value="true" />
      <Checkbox id="wt-task-2" name="task-2" label="Print the formula sheet" />
      <Checkbox id="wt-task-3" name="task-3" label="Confirm the room number" />
    </div>
    <Input id="wt-new-task" name="new-task" label="New task" placeholder="Add a task" />
    <Button variant="primary" size="sm" style="margin-block-start: var(--wsu-space-2)">Add task</Button>
  </div>
</Window>`,
    blade: `<x-wsu::window title="Exam prep">
    <div style="inline-size: 100%; box-sizing: border-box; padding: var(--wsu-space-6) var(--wsu-space-4)">
        <p style="margin: 0 0 var(--wsu-space-3); font-weight: var(--wsu-font-weight-bold)">Before the exam</p>
        <div style="display: grid; gap: var(--wsu-space-1); margin-block-end: var(--wsu-space-3)">
            <x-wsu::form.checkbox name="task-1" label="Review lecture notes" checked />
            <x-wsu::form.checkbox name="task-2" label="Print the formula sheet" />
            <x-wsu::form.checkbox name="task-3" label="Confirm the room number" />
        </div>
        <x-wsu::form.input name="new-task" label="New task" placeholder="Add a task" />
        <x-wsu::button variant="primary" size="sm" style="margin-block-start: var(--wsu-space-2)">Add task</x-wsu::button>
    </div>
</x-wsu::window>`,
  },
  {
    slug: 'phone',
    name: 'Phone',
    group: 'content',
    contract: 'wsu-phone',
    summary: 'A phone body around whatever the slot holds.',
    a11y: [
      'Unlike the browser and window frames, this one is not hidden: its shape is what tells a sighted reader the content inside is a phone screen rather than a page, so it carries role="group" and a label instead. Only the notch, which has nothing of its own to say, is aria-hidden.',
    ],
    vue: `<Phone label="Phone preview">
  <p class="wsu-prose">Next class: CSC 2110 at 10:30</p>
</Phone>`,
    blade: `<x-wsu::phone label="Phone preview">
    <p class="wsu-prose">Next class: CSC 2110 at 10:30</p>
</x-wsu::phone>`,
  },
  {
    slug: 'terminal',
    name: 'Terminal',
    group: 'content',
    contract: 'wsu-terminal',
    summary: 'A recorded terminal session: what running something looked like, not code to take away.',
    a11y: [
      'wsu-codeblock owns code somebody is meant to copy, with a language label and a copy button. This is the opposite case, a transcript, so it carries neither: offering to copy a screenshot of a terminal would claim the lines are something they are not.',
      "Each line's prompt is illustration rather than content, the same relation a timeline's marker has to its entry: aria-hidden and unselectable, so it is never read aloud and never dragged into a manual copy of the line.",
    ],
    vue: `<Terminal
  label="Subscribing to the calendar feed"
  :lines="[
    { prompt: '$', text: 'curl -O webcal://calendar.wayne.edu/registration/ee6515.ics' },
    { prompt: '>', text: 'Downloading ee6515.ics...' },
    { prompt: '>', text: 'Done.' },
  ]"
/>`,
    blade: `<x-wsu::terminal label="Subscribing to the calendar feed" :lines="[
    ['prompt' => '$', 'text' => 'curl -O webcal://calendar.wayne.edu/registration/ee6515.ics'],
    ['prompt' => '>', 'text' => 'Downloading ee6515.ics...'],
    ['prompt' => '>', 'text' => 'Done.'],
]" />`,
  },
  {
    slug: 'countdown',
    name: 'Countdown',
    group: 'content',
    contract: 'wsu-countdown',
    summary: 'A count to a fixed moment: a registration deadline, an application closing.',
    a11y: [
      'The digits are cosmetic. The <time> beside the label is labeled by that sentence and read on request, aria-live="off", rather than announced on every tick, because a live region repeating itself every second would drown out the rest of the page.',
      'The pause button is the WCAG 2.2.2 mechanism for a display that moves on its own for more than five seconds with nothing essential about the movement: it freezes the digits and the <time> text, never the target moment itself, which keeps arriving on schedule either way.',
      'data-wsu-countdown carries no script of its own on any of the four paths; the ticking lives once in wayne-ui-css/theme.',
    ],
    vue: `<Countdown
  target="2027-11-08T23:59:00-05:00"
  label="Registration closes in"
  subject="Registration"
/>`,
    blade: `<x-wsu::countdown target="2027-11-08T23:59:00-05:00" label="Registration closes in" subject="Registration" />`,
  },
  {
    slug: 'text-rotate',
    name: 'TextRotate',
    group: 'content',
    contract: 'wsu-rotator',
    summary: 'A short list of facts, shown one at a time: an announcement strip rather than a marketing carousel.',
    a11y: [
      'Every item stays in the document and in the accessibility tree the whole time; only which one carries data-wsu-rotate-active, and therefore which one renders at full opacity, ever changes. A screen reader user who reaches this control gets the whole list, in document order, whatever happens to be current at that moment.',
      'The pause button is the same WCAG 2.2.2 mechanism the countdown carries, for the same reason: this moves on its own, indefinitely, with nothing essential riding on the rotation itself.',
    ],
    vue: `<TextRotate
  label="Announcements"
  :items="[
    '2 seats just opened in CSC 2110.',
    'Advising hours are extended through Friday.',
  ]"
/>`,
    blade: `<x-wsu::text-rotate label="Announcements" :items="[
    '2 seats just opened in CSC 2110.',
    'Advising hours are extended through Friday.',
]" />`,
  },
  {
    slug: 'divider',
    name: 'Divider',
    group: 'content',
    contract: 'wsu-divider',
    summary: 'A rule between blocks of content, with an optional label.',
    a11y: [
      'role="separator" rather than <hr>, because <hr> cannot contain the label: a divider reading "OR" needs the word in the accessibility tree, not painted as a pseudo-element only a sighted mouse user receives.',
    ],
    vue: `<p class="wsu-prose">Your registered courses.</p>
<Divider>Saved plans</Divider>
<p class="wsu-prose">Plans you have not registered for yet.</p>`,
    blade: `<p class="wsu-prose">Your registered courses.</p>
<x-wsu::divider>Saved plans</x-wsu::divider>
<p class="wsu-prose">Plans you have not registered for yet.</p>`,
  },
  {
    slug: 'progress',
    name: 'Progress',
    group: 'content',
    contract: 'wsu-progress',
    summary: 'A determinate progress bar.',
    a11y: [
      '<progress> already carries its role and value to assistive technology; label is required and says what the number means, since "40 percent" with nothing to say 40 percent of what tells a screen reader user less than the sighted heading beside it does.',
    ],
    vue: `<Progress :value="12" :max="15" label="Credits enrolled toward the 15 required" />`,
    blade: `<x-wsu::progress :value="12" :max="15" label="Credits enrolled toward the 15 required" />`,
  },
  {
    slug: 'card',
    name: 'Card',
    group: 'content',
    contract: 'wsu-card',
    summary: 'A bounded block of related content, with an optional title and footer.',
    a11y: [
      'The card itself is never the clickable thing. A whole-card link swallows text selection, gives one enormous target with no name of its own, and hides any other control inside it. The link goes on the title or in the footer.',
      'titleLevel is a prop so the document outline stays in order when cards are nested or gridded.',
    ],
    vue: `<Card title="Winter 2027 registration" :title-level="3">
  <p class="wsu-prose">Registration closes 8 November. Holds must be cleared first.</p>
  <template #footer>
    <Button variant="primary">Open registration</Button>
    <Button variant="ghost">Remind me</Button>
  </template>
</Card>`,
    blade: `<x-wsu::card title="Winter 2027 registration" :level="3">
    <p class="wsu-prose">Registration closes 8 November. Holds must be cleared first.</p>
    <x-slot:footer>
        <x-wsu::button variant="primary">Open registration</x-wsu::button>
        <x-wsu::button variant="ghost">Remind me</x-wsu::button>
    </x-slot:footer>
</x-wsu::card>`,
  },
  {
    slug: 'stat',
    name: 'Stat',
    group: 'content',
    contract: 'wsu-stat',
    summary: 'A single headline figure with its label.',
    a11y: [
      'Label first in the DOM, value second, so it is read as "credits enrolled, 12" rather than "12, credits enrolled". The stylesheet does not reorder them, because a CSS-only reorder leaves reading order and visual order disagreeing (1.3.2).',
    ],
    vue: `<Stat label="Credits enrolled" value="12" />
<Stat label="Credits required" value="15" />
<Stat label="Holds" value="1" />
<Stat label="Waitlisted" value="2" />`,
    blade: `<x-wsu::stat label="Credits enrolled" value="12" />
<x-wsu::stat label="Credits required" value="15" />
<x-wsu::stat label="Holds" value="1" />
<x-wsu::stat label="Waitlisted" value="2" />`,
  },
  {
    slug: 'data-table',
    name: 'DataTable',
    group: 'content',
    contract: 'wsu-table',
    summary: 'A sortable table of records, with a caption and row headers.',
    a11y: [
      'The scroll container is a labeled region with tabindex="0", so a keyboard user can scroll it sideways without a pointer (2.1.1).',
      'Sort state is aria-sort on the column header, and the sort control is a real button inside the th.',
      'The caption is not optional in practice. A table with no caption is a wall of numbers to anyone arriving by keyboard.',
    ],
    vue: `<DataTable
  caption="Available courses, Winter 2027"
  :columns="columns"
  :rows="rows"
  :sort="{ key: 'course', direction: 'ascending' }"
/>`,
    blade: `<x-wsu::table caption="Available courses, Winter 2027">
    <thead>
        <tr>
            <th scope="col">Course</th>
            <th scope="col">Title</th>
            <th scope="col">Credits</th>
            <th scope="col">Status</th>
        </tr>
    </thead>
    <tbody>
        <tr>
            <th scope="row">CSC 2110</th><td>Computer Science I</td><td>4</td>
            <td><x-wsu::badge variant="success">Open</x-wsu::badge></td>
        </tr>
    </tbody>
</x-wsu::table>`,
    bladeCompare: false,
    bladeNote:
      'The Blade table is the wrapper and the caption; rows are written as ordinary table markup. Sorting on the Blade path is a server round trip, so there is no sort button to emit.',
    data: {
      columns: [
        { key: 'course', label: 'Course', sortable: true },
        { key: 'title', label: 'Title', sortable: true },
        { key: 'credits', label: 'Credits', sortable: true },
        { key: 'seats', label: 'Seats' },
      ],
      rows: [
        { course: 'CSC 2110', title: 'Computer Science I', credits: 4, seats: '12 of 40' },
        { course: 'MAT 2010', title: 'Calculus I', credits: 4, seats: '0 of 35' },
        { course: 'ENG 3050', title: 'Technical Communication', credits: 3, seats: '4 of 25' },
        { course: 'HIS 1300', title: 'The American Experience', credits: 3, seats: '22 of 60' },
      ],
    },
  },
  {
    slug: 'pagination',
    name: 'Pagination',
    group: 'content',
    contract: 'wsu-pagination',
    summary: 'Page links, eliding the middle when there are many.',
    a11y: [
      'With no href the items render as buttons, not as anchors without one. An a without href is not focusable and has no link role (2.1.1, 4.1.2).',
      'The current page is aria-current="page"; previous and next carry names rather than only chevrons.',
    ],
    vue: `<Pagination :current="4" :total="12" :href="page => '#page-' + page" label="Catalog pages" />`,
    blade: `<x-wsu::pagination :links="$links" label="Catalog pages" />`,
    bladeCompare: false,
    bladeNote:
      'The Blade component takes a Laravel paginator or a prepared link array, because on that path the page set comes from the query, not from the client.',
    bladeData: {
      links: [
        { label: '1', url: '#page-1', active: false },
        { label: '2', url: '#page-2', active: true },
        { label: '3', url: '#page-3', active: false },
      ],
    },
  },
  {
    slug: 'tabs',
    name: 'Tabs',
    group: 'content',
    contract: 'wsu-tabs__list',
    summary: 'The ARIA tab pattern, keyboard contract included.',
    a11y: [
      'A roving tabindex. The tab list is one stop in the tab order; Left and Right move between tabs, Home and End jump to the ends.',
      'Leaving every tab focusable makes a keyboard user press Tab past all of them to reach the panel, which is the tedium the pattern exists to remove.',
      'Activation is automatic: moving focus selects, because every panel is already in the document and switching one is cheap.',
      'The Blade js variant hands its markup to the same shared runtime the static and raw-PHP paths use, rather than claiming the widget without wiring it: the arrow keys, Home and End work identically on all three, checked in packages/vue/test/tabs-runtime.test.js because that is the one place a real DOM exists to assert against for paths with no component layer.',
    ],
    vue: `<Tabs v-model="tab" :tabs="tabs" label="Course details">
  <template #schedule><p class="wsu-prose">Monday and Wednesday, 10:30 to 11:45.</p></template>
  <template #prerequisites><p class="wsu-prose">CSC 1100 with a grade of C or better.</p></template>
  <template #seats><p class="wsu-prose">12 of 40 seats remain.</p></template>
</Tabs>`,
    blade: `<x-wsu::tabs :items="$items" label="Course details" js>
    <x-slot:schedule><p class="wsu-prose">Monday and Wednesday, 10:30 to 11:45.</p></x-slot:schedule>
    <x-slot:prerequisites><p class="wsu-prose">CSC 1100 with a grade of C or better.</p></x-slot:prerequisites>
    <x-slot:seats><p class="wsu-prose">12 of 40 seats remain.</p></x-slot:seats>
</x-wsu::tabs>`,
    data: {
      tab: 'schedule',
      tabs: [
        { id: 'schedule', label: 'Schedule' },
        { id: 'prerequisites', label: 'Prerequisites' },
        { id: 'seats', label: 'Seats' },
      ],
    },
    bladeData: {
      items: [
        { id: 'schedule', label: 'Schedule' },
        { id: 'prerequisites', label: 'Prerequisites' },
        { id: 'seats', label: 'Seats' },
      ],
    },
  },

  {
    slug: 'carousel',
    name: 'Carousel',
    group: 'content',
    contract: 'wsu-carousel',
    summary: 'A set of slides, moved between with Previous, Next or a row of dots. Never advances on its own.',
    a11y: [
      'The dots are Tabs under a different name: role="tablist", a roving tabindex, the same Left/Right/Home/End movement. Previous and Next move the same selection a dot does, so the two can never disagree about which slide is current.',
      'No autoplay, so unlike TextRotate above there is no pause control to omit by mistake: WCAG 2.2.2 only applies to content that moves without being asked, and nothing here does.',
    ],
    vue: `<Carousel v-model="highlight" label="Campus highlights" :slides="slides">
  <template #aid><p class="wsu-prose">The priority deadline for Fall 2027 is March 1.</p></template>
  <template #advising><p class="wsu-prose">Advising is open until 7 PM on Tuesdays this month.</p></template>
</Carousel>`,
    blade: `<x-wsu::carousel label="Campus highlights" :slides="[
    ['id' => 'aid', 'label' => 'Apply for financial aid'],
    ['id' => 'advising', 'label' => 'Extended advising hours'],
]">
    <x-slot:aid><p class="wsu-prose">The priority deadline for Fall 2027 is March 1.</p></x-slot:aid>
    <x-slot:advising><p class="wsu-prose">Advising is open until 7 PM on Tuesdays this month.</p></x-slot:advising>
</x-wsu::carousel>`,
    data: {
      highlight: 'aid',
      slides: [
        { id: 'aid', label: 'Apply for financial aid' },
        { id: 'advising', label: 'Extended advising hours' },
      ],
    },
    bladeData: {
      slides: [
        { id: 'aid', label: 'Apply for financial aid' },
        { id: 'advising', label: 'Extended advising hours' },
      ],
    },
  },

  /* =============================================================== forms */
  {
    slug: 'input',
    name: 'Input',
    group: 'forms',
    contract: 'wsu-input',
    summary: 'A text field with its label, hint and error already wired together.',
    a11y: [
      'The hint sits above the control so it is read before the user starts typing rather than discovered afterwards.',
      'aria-describedby lists the hint and the error in DOM order, and is undefined rather than empty when there is nothing to point at. aria-describedby="" is a dangling reference some screen readers report as one.',
      'Required is the word "(required)" beside the label as well as the attribute. A bare asterisk is announced as "star" or skipped, depending on the screen reader.',
      'autocomplete is never guessed. WCAG 1.3.5 wants the right token, and there is none this component could pick that would be right more often than wrong.',
    ],
    vue: `<Input
  id="course"
  name="course"
  label="Course number"
  hint="Subject code and number, for example CSC 2110"
  placeholder="CSC 2110"
  required
  model-value="MAT 2010"
/>`,
    blade: `<x-wsu::form.input
    id="course"
    name="course"
    label="Course number"
    hint="Subject code and number, for example CSC 2110"
    value="MAT 2010"
    required
/>`,
    bladeCompare: false,
    bladeNote:
      'The Blade input has no placeholder prop, because a placeholder that duplicates the label is the most common way a field loses its visible label.',
  },
  {
    slug: 'select',
    name: 'Select',
    group: 'forms',
    contract: 'wsu-select',
    summary: 'A native select. Not a listbox reimplementation.',
    a11y: [
      'A native select gets the platform picker on a phone, type-ahead on a desktop, and the right screen reader mode for free. Every custom replacement has to re-earn all three.',
    ],
    vue: `<Select
  id="term"
  name="term"
  label="Term"
  :options="options"
  model-value="winter-2027"
/>`,
    blade: `<x-wsu::form.select id="term" name="term" label="Term" :options="$options" value="winter-2027" />`,
    data: {
      options: [
        { value: 'winter-2027', label: 'Winter 2027' },
        { value: 'spring-2027', label: 'Spring/Summer 2027' },
        { value: 'fall-2027', label: 'Fall 2027' },
      ],
    },
    bladeData: {
      options: {
        'winter-2027': 'Winter 2027',
        'spring-2027': 'Spring/Summer 2027',
        'fall-2027': 'Fall 2027',
      },
    },
  },
  {
    slug: 'textarea',
    name: 'Textarea',
    group: 'forms',
    contract: 'wsu-textarea',
    summary: 'Multi-line text, shown here in its error state.',
    a11y: [
      'The error is text, has an icon, and is referenced by aria-describedby. Never the red border alone (1.4.1, 3.3.1).',
      'aria-invalid is set from the same error value that renders the message, so the two cannot disagree.',
    ],
    vue: `<Textarea
  id="reason"
  name="reason"
  label="Reason"
  placeholder="Why do you need this override?"
  required
  error="Tell us why you need this override."
/>`,
    blade: `<x-wsu::form.textarea
    id="reason"
    name="reason"
    label="Reason"
    required
    error="Tell us why you need this override."
/>`,
    bladeCompare: false,
    bladeNote: 'Same reason as Input: no placeholder prop on the Blade path.',
  },
  {
    slug: 'checkbox',
    name: 'Checkbox',
    group: 'forms',
    contract: 'wsu-checkbox',
    summary: 'A single checkbox, or one of a set bound to an array.',
    a11y: [
      'The control sits inside its label, so the whole row is the target rather than the 16px box.',
    ],
    vue: `<Checkbox id="advisor" name="advisor" label="I have spoken with my advisor" />`,
    blade: `<x-wsu::form.checkbox id="advisor" name="advisor" label="I have spoken with my advisor" />`,
  },
  {
    slug: 'radio-group',
    name: 'RadioGroup',
    group: 'forms',
    contract: 'wsu-radio',
    summary: 'A set of radios in a fieldset, with one legend and one error for the group.',
    a11y: [
      'A fieldset and legend, not a paragraph above the options. Without it a screen reader user hears the option labels with nothing saying what the question was.',
      'One error message for the group, referenced by every radio in it.',
    ],
    vue: `<RadioGroup
  name="delivery"
  label="Delivery method"
  :options="options"
  model-value="in-person"
  hint="Hybrid sections meet on campus once a week."
/>`,
    blade: `<x-wsu::form.radio
    name="delivery"
    label="Delivery method"
    :options="$options"
    value="in-person"
    hint="Hybrid sections meet on campus once a week."
/>`,
    data: {
      options: [
        { value: 'in-person', label: 'In person' },
        { value: 'online', label: 'Online' },
        { value: 'hybrid', label: 'Hybrid' },
      ],
    },
    bladeData: {
      options: { 'in-person': 'In person', online: 'Online', hybrid: 'Hybrid' },
    },
  },
  {
    slug: 'error-summary',
    name: 'ErrorSummary',
    group: 'forms',
    contract: 'wsu-error-summary',
    summary: 'Everything that failed validation, at the top of the form, each entry linking to its field.',
    a11y: [
      'WCAG 3.3.1. A form that fails validation and only marks its fields leaves a screen reader user to hunt for what went wrong.',
      'It takes focus on render, so the first thing after a failed submit is a statement of what to fix. That is the default, and the sample below turns it off with :autofocus="false" only because this page carries GALLERY_ENTRY_COUNT components and one of them grabbing focus on load would move everybody else out from under the reader. With autofocus off the component falls back to role="alert", so it is still announced.',
      'It accepts a Laravel MessageBag, an Inertia error object or a plain map, so the Blade and Vue paths feed it the shape they already have.',
    ],
    vue: `<ErrorSummary :errors="errors" :autofocus="false" />`,
    blade: `<x-wsu::form.error-summary :errors="$errors" />`,
    bladeNote:
      'On the Blade path $errors is Laravel’s shared validation bag, already in scope in every view. The sample passes one explicitly so it renders here.',
    divergence:
      'The two paths write the title differently. Vue renders a real heading, so it appears in a screen reader’s heading list and can be jumped to. Blade renders a paragraph with class wsu-alert__title and a visible icon. Both are announced, because the container is focused or has role="alert", but only one is navigable. The generator found this by comparing the two renders: the Blade output emits wsu-alert__title and wsu-icon, and the Vue output emits neither.',
    data: {
      errors: {
        reason: 'Tell us why you need this override.',
        course: 'That course number does not exist in Winter 2027.',
      },
    },
  },

  /* ============================================================ feedback */
  {
    slug: 'alert',
    name: 'Alert',
    group: 'feedback',
    contract: 'wsu-alert',
    summary: 'An inline message about the page or the last action.',
    a11y: [
      'Meaning is carried three ways: the icon, the status word, and the color. The status word is visually hidden when a title is given, because the title is already doing that job on screen.',
      'role follows severity. alert interrupts what is being read, which is right for a failure and wrong for "your tuition has been assessed", so everything below danger is a polite status.',
    ],
    vue: `<Alert variant="info" title="Term opens Monday">Registration for Winter 2027 opens at 07:00.</Alert>
<Alert variant="success" title="Tuition assessed">Your winter balance is available in Academica.</Alert>
<Alert variant="warning" title="Advising hold">You must meet with an advisor before registering for more than 12 credits.</Alert>
<Alert variant="danger" title="Registration failed">CSC 2110 has no seats. Nothing was changed.</Alert>`,
    blade: `<x-wsu::alert variant="info" title="Term opens Monday">Registration for Winter 2027 opens at 07:00.</x-wsu::alert>
<x-wsu::alert variant="success" title="Tuition assessed">Your winter balance is available in Academica.</x-wsu::alert>
<x-wsu::alert variant="warning" title="Advising hold">You must meet with an advisor before registering for more than 12 credits.</x-wsu::alert>
<x-wsu::alert variant="danger" title="Registration failed">CSC 2110 has no seats. Nothing was changed.</x-wsu::alert>`,
    divergence:
      'The Vue component renders a visually hidden severity word ("Warning:", "Error:") before the body; the Blade component does not. With a title, both paths say what happened in words. Without one, the Blade alert carries its severity in the icon and the color only, and the icon is aria-hidden. The generator found this by comparing the two renders: the Vue output emits wsu-sr-only and the Blade output does not.',
  },
  {
    slug: 'dialog',
    name: 'Dialog',
    group: 'feedback',
    contract: 'wsu-dialog',
    preview: 'interactive',
    summary: 'A modal built on the native dialog element and the top layer.',
    a11y: [
      'showModal gives the focus trap, the inert background and the Escape handler from the platform rather than from a script that has to be maintained.',
      'Focus returns to whatever opened it on close (2.4.3).',
      'Entry and exit use @starting-style and allow-discrete. visibility is deliberately not transitioned, because a discrete flip does not commit synchronously and a focus() call is then silently dropped.',
    ],
    vue: `<Button variant="danger" @click="open = true">Drop CSC 2110</Button>
<Dialog v-model:open="open" title="Drop this course?">
  <p class="wsu-prose">CSC 2110 will be removed from your Winter 2027 schedule. Seats are not held.</p>
  <template #footer>
    <Button variant="danger" @click="open = false">Drop the course</Button>
    <Button variant="ghost" @click="open = false">Keep it</Button>
  </template>
</Dialog>`,
    blade: `<x-wsu::dialog id="drop-course" title="Drop this course?">
    <p class="wsu-prose">CSC 2110 will be removed from your Winter 2027 schedule.</p>
    <x-slot:footer>
        <x-wsu::button variant="danger">Drop the course</x-wsu::button>
    </x-slot:footer>
</x-wsu::dialog>`,
    bladeCompare: false,
    bladeNote:
      'The Blade dialog is always in the document and is opened by a data-wsu-dialog-open attribute, so its markup is the closed state.',
    data: { open: false },
  },
  {
    slug: 'empty-state',
    name: 'EmptyState',
    group: 'feedback',
    contract: 'wsu-empty',
    summary: 'Nothing here yet, and what to do about it.',
    a11y: [
      'The icon is decorative and the sentence carries the meaning. An empty state that is only a gray illustration says nothing to anyone not looking at it.',
    ],
    vue: `<EmptyState icon="book-open" message="No saved course plans yet.">
  <template #action>
    <Button variant="outline" size="sm">Create a plan</Button>
  </template>
</EmptyState>`,
    blade: `<x-wsu::empty-state icon="book-open" message="No saved course plans yet.">
    <x-wsu::button variant="outline" size="sm">Create a plan</x-wsu::button>
</x-wsu::empty-state>`,
  },
  {
    slug: 'skeleton',
    name: 'Skeleton',
    group: 'feedback',
    contract: 'wsu-skeleton',
    summary: 'A placeholder while content loads.',
    a11y: [
      'Announced as "Loading" by default rather than being a silent gray rectangle. Set label to an empty string where a live region is already saying it.',
      'The shimmer is removed under prefers-reduced-motion, which is handled globally rather than per component.',
    ],
    vue: `<Skeleton width="60%" height="1.5rem" />
<Skeleton width="100%" label="" />
<Skeleton width="80%" label="" />`,
    blade: null,
    bladeNote:
      'No Blade equivalent. A server-rendered page has the data before it renders, so a skeleton on that path would be a placeholder for something already in hand.',
  },
  {
    slug: 'toast',
    name: 'Toast',
    group: 'feedback',
    contract: 'wsu-toast',
    preview: 'interactive',
    summary: 'A transient message, queued through a live region.',
    a11y: [
      'One live region for the whole queue, mounted once. A live region created at the moment of the announcement is not reliably read.',
      'The timer pauses on hover and on focus, so a toast cannot expire while somebody is reading it or tabbing to its dismiss button (2.2.1).',
      'A danger toast is assertive; everything else is polite.',
    ],
    vue: `<Button variant="primary" @click="notify()">Save the schedule</Button>
<Toasts />`,
    blade: null,
    bladeNote:
      'No Blade equivalent. The Blade path uses a session flash message rendered as an Alert, which does not disappear on a timer and does not need one.',
    data: {},
  },
]

/**
 * The ErrorSummary entry's own a11y note names how many components share this
 * page, because that count is the reason its sample turns autofocus off. It
 * is patched in here, after EXAMPLES is fully built, rather than written as a
 * literal in the entry above, because an entry cannot read the length of the
 * array it is still being defined inside. Patching it against EXAMPLES.length
 * means the count on the page can never drift from the entries actually on
 * the page, the way a hand-typed "33" once did while the gallery had grown to
 * 50.
 */
;(() => {
  const errorSummary = EXAMPLES.find((example) => example.slug === 'error-summary')
  if (!errorSummary) {
    throw new Error('The error-summary example moved or was removed; its a11y note patch has nothing to patch.')
  }
  const before = errorSummary.a11y[1]
  errorSummary.a11y[1] = before.replace('GALLERY_ENTRY_COUNT', String(EXAMPLES.length))
  if (errorSummary.a11y[1] === before) {
    throw new Error('GALLERY_ENTRY_COUNT placeholder not found in the error-summary a11y note; it may have been edited out from under this patch.')
  }
})()

/** Slugs in the order the page renders them, grouped. */
export function grouped() {
  return GROUPS.map((group) => ({
    ...group,
    items: EXAMPLES.filter((example) => example.group === group.id),
  }))
}

/**
 * Whether the gallery page mounts this entry as a live component.
 *
 * Exported because two places need the answer and they must not disagree:
 * scripts/generate-gallery.mjs decides what to compile to a render function,
 * and LivePreview.vue decides what to mount. When those two drifted apart the
 * symptom was a preview box that rendered nothing, with no error anywhere,
 * which is the worst way for a gallery to be wrong.
 */
export function isMounted(example) {
  return !['frame', 'none'].includes(example.preview ?? 'inline')
}
