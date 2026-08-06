/**
 * The markup contract.
 *
 * apps/examples/static-html/index.html and public-app.html are the source of
 * truth for what WayneUI markup looks like, and that makes
 * binding rather than advisory. scripts/extract-contract.mjs turns the two
 * templates into contract/markup-contract.json — every class, every data
 * attribute, the tag each component uses, and the ARIA each one carries — and
 * this file holds the Vue package to it.
 *
 * The direction is one way. If something here fails, the component is wrong;
 * the template is not adjusted to match it.
 *
 * The fixtures below are the Vue rendering of the two templates, composed the
 * way an application would compose them. That is deliberate: checking a
 * component in isolation proves it can emit the right class, and checking the
 * composition proves the page actually does.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import { mountInPage } from './helpers.js'

import Accordion from '../src/components/Accordion.vue'
import Alert from '../src/components/Alert.vue'
import AppBar from '../src/components/AppBar.vue'
import AppShell from '../src/components/AppShell.vue'
import Avatar from '../src/components/Avatar.vue'
import Badge from '../src/components/Badge.vue'
import Breadcrumbs from '../src/components/Breadcrumbs.vue'
import Browser from '../src/components/Browser.vue'
import Button from '../src/components/Button.vue'
import Card from '../src/components/Card.vue'
import Carousel from '../src/components/Carousel.vue'
import Chat from '../src/components/Chat.vue'
import CodeBlock from '../src/components/CodeBlock.vue'
import Checkbox from '../src/components/Checkbox.vue'
import Countdown from '../src/components/Countdown.vue'
import DataTable from '../src/components/DataTable.vue'
import Dialog from '../src/components/Dialog.vue'
import Divider from '../src/components/Divider.vue'
import Phone from '../src/components/Phone.vue'
import Progress from '../src/components/Progress.vue'
import EmptyState from '../src/components/EmptyState.vue'
import EnvRibbon from '../src/components/EnvRibbon.vue'
import ErrorSummary from '../src/components/ErrorSummary.vue'
import Footer from '../src/components/Footer.vue'
import Input from '../src/components/Input.vue'
import Kbd from '../src/components/Kbd.vue'
import Loading from '../src/components/Loading.vue'
import Masthead from '../src/components/Masthead.vue'
import OfficialFooter from '../src/components/OfficialFooter.vue'
import OfficialHeader from '../src/components/OfficialHeader.vue'
import PageHeader from '../src/components/PageHeader.vue'
import Pagination from '../src/components/Pagination.vue'
import RadioGroup from '../src/components/RadioGroup.vue'
import Select from '../src/components/Select.vue'
import Sidebar from '../src/components/Sidebar.vue'
import SidebarNav from '../src/components/SidebarNav.vue'
import Skeleton from '../src/components/Skeleton.vue'
import SkipLink from '../src/components/SkipLink.vue'
import Stat from '../src/components/Stat.vue'
import StatusDot from '../src/components/StatusDot.vue'
import Tabs from '../src/components/Tabs.vue'
import Terminal from '../src/components/Terminal.vue'
import Textarea from '../src/components/Textarea.vue'
import TextRotate from '../src/components/TextRotate.vue'
import Timeline from '../src/components/Timeline.vue'
import Toast from '../src/components/Toast.vue'
import Toasts from '../src/components/Toasts.vue'
import UniversityFooter from '../src/components/UniversityFooter.vue'
import Window from '../src/components/Window.vue'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..', '..', '..')

const contract = JSON.parse(
  readFileSync(join(ROOT, 'contract', 'markup-contract.json'), 'utf8'),
)

/** Every `.wsu-*` class the stylesheet defines, across all three layers. */
const definedClasses = new Set(
  ['base.css', 'components.css', 'chrome.css']
    .flatMap((file) => [
      ...readFileSync(join(ROOT, 'packages', 'css', 'src', file), 'utf8').matchAll(
        /\.(wsu-[\w-]+)/g,
      ),
    ])
    .map((match) => match[1]),
)

/**
 * Classes the page author writes, not a component.
 *
 * `wsu-prose` and `wsu-stack` are layout aids from base.css that a page applies
 * to its own content. `wsu-field__hint` is a component class — Input, Select and
 * Textarea all emit it, which forms.test.js covers — but the public template
 * also uses it bare for a live result count, which is page copy rather than a
 * field. Listing them here says plainly that no component owns them, instead of
 * quietly widening the fixture until the assertion passes.
 */
const PAGE_AUTHORED = new Set(['wsu-prose', 'wsu-stack', 'wsu-field__hint'])

/** Every `wsu-*` class in a rendered tree. */
function classesInDom(element) {
  const found = new Set()
  for (const node of [element, ...element.querySelectorAll('*')]) {
    for (const name of node.classList ?? []) {
      if (name.startsWith('wsu-')) found.add(name)
    }
  }
  return found
}

/** Every `data-wsu-*` attribute in a rendered tree. */
function dataAttributesInDom(element) {
  const found = new Set()
  for (const node of [element, ...element.querySelectorAll('*')]) {
    for (const attribute of node.attributes ?? []) {
      if (attribute.name.startsWith('data-wsu-')) found.add(attribute.name)
    }
  }
  return found
}

/**
 * The same shape the extractor records for a component class: which tags carry
 * it, and which accessibility attributes appear on them.
 *
 * The extractor matches on a word boundary, so `wsu-app-bar__search` also picks
 * up `-field`, `-row`, `-toggle` and `-hint` — the whole search control rather
 * than only its form. Matching that here is what makes the two comparable.
 */
const A11Y = [
  'aria-current',
  'aria-label',
  'aria-labelledby',
  'aria-describedby',
  'aria-hidden',
  'aria-invalid',
  'aria-expanded',
  'aria-selected',
  'aria-controls',
  'aria-live',
  'role',
  'scope',
  'tabindex',
  'hidden',
  'autofocus',
]

/**
 * Attributes whose entire purpose is to point at something. Mirrors
 * `POINTING_ATTRS`/`classifyPointer`/`extractLinks` in
 * scripts/extract-contract.mjs; see that file's comment for the rule this
 * applies (external URLs compared exactly, id references compared by the
 * kind of element they resolve to, everything else only for presence).
 */
const POINTING_ATTRS = ['href', 'src', 'for', 'aria-controls', 'aria-describedby', 'aria-labelledby', 'headers']
const ID_REF_ATTRS = new Set(['for', 'aria-controls', 'aria-describedby', 'aria-labelledby', 'headers'])

function classifyPointer(attr, rawValue) {
  const value = rawValue.trim()
  if (!value) return null
  if (ID_REF_ATTRS.has(attr)) return { kind: 'ref', ids: value.split(/\s+/).filter(Boolean) }
  if (value.startsWith('#')) {
    if (value.length === 1) return { kind: 'route' }
    return { kind: 'ref', ids: [value.slice(1)] }
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return { kind: 'external', value }
  return { kind: 'route' }
}

/**
 * The pointing-attribute facts for every component class, attributed to the
 * nearest enclosing element carrying one of the contract's classes,
 * including itself. Mirrors extractLinks() in scripts/extract-contract.mjs;
 * a real DOM makes the walk and the id lookup direct instead of a hand-rolled
 * tag scanner.
 */
function computeLinks(root, componentClasses) {
  const componentSet = new Set(componentClasses)
  const links = {}

  const record = (owner, attr, rawValue) => {
    if (!owner) return
    const c = classifyPointer(attr, rawValue)
    if (!c) return
    links[owner] ??= {}
    links[owner][attr] ??= { external: new Set(), route: false, ref: new Set(), refBroken: false }
    const entry = links[owner][attr]
    if (c.kind === 'external') entry.external.add(c.value)
    else if (c.kind === 'route') entry.route = true
    else {
      for (const id of c.ids) {
        const target = root.querySelector(`[id="${id}"]`)
        if (target) entry.ref.add(target.tagName.toLowerCase())
        else entry.refBroken = true
      }
    }
  }

  const walk = (node, inheritedOwner) => {
    const className = node.getAttribute?.('class') ?? ''
    const selfOwner = className.split(/\s+/).find((c) => componentSet.has(c)) ?? null
    const owner = selfOwner ?? inheritedOwner

    for (const attr of POINTING_ATTRS) {
      if (node.hasAttribute?.(attr)) record(owner, attr, node.getAttribute(attr))
    }

    for (const child of node.children ?? []) walk(child, owner)
  }

  walk(root, null)

  const out = {}
  for (const [owner, attrs] of Object.entries(links)) {
    out[owner] = {}
    for (const [attr, entry] of Object.entries(attrs)) {
      const rec = {}
      if (entry.external.size) rec.external = [...entry.external].sort()
      if (entry.route) rec.route = true
      if (entry.ref.size) rec.ref = [...entry.ref].sort()
      if (entry.refBroken) rec.refBroken = true
      out[owner][attr] = rec
    }
  }
  return out
}

function componentShape(root, componentClass) {
  const boundary = new RegExp(`\\b${componentClass}\\b`)
  const tags = new Set()
  const a11y = new Set()

  for (const node of [root, ...root.querySelectorAll('*')]) {
    const className = node.getAttribute?.('class')
    if (!className || !boundary.test(className)) continue

    tags.add(node.tagName.toLowerCase())
    for (const attribute of A11Y) {
      if (node.hasAttribute(attribute)) a11y.add(attribute)
    }
  }

  return { tags: [...tags].sort(), a11y: [...a11y].sort() }
}

/* ------------------------------------------------------------- fixtures */

const nav = [
  { label: 'Term', href: '#', current: true },
  { label: 'Catalog', href: '#' },
  { label: 'Advising', href: '#' },
]

const sidebarItems = [
  { label: 'Select courses', href: '#', icon: 'clipboard-list', current: true },
  { label: 'My schedule', href: '#', icon: 'calendar' },
  { label: 'Course catalog', href: '#', icon: 'book-open' },
]

const crumbs = [
  { label: 'Home', href: '#' },
  { label: 'Registration', href: '#' },
  { label: 'Select courses', href: '#' },
]

const columns = [
  { key: 'course', label: 'Course', sortable: true },
  { key: 'title', label: 'Title' },
  { key: 'credits', label: 'Credits' },
  { key: 'status', label: 'Status' },
]

const rows = [
  { course: 'CSC 2110', title: 'Computer Science I', credits: 4, status: 'Open' },
  { course: 'MAT 2010', title: 'Calculus I', credits: 4, status: 'Closed' },
  { course: 'ENG 3050', title: 'Technical Communication', credits: 3, status: 'Waitlist' },
]

const BADGE = { Open: 'success', Closed: 'danger', Waitlist: 'accent' }

const courseTabs = [
  { id: 'schedule', label: 'Schedule' },
  { id: 'prerequisites', label: 'Prerequisites' },
  { id: 'seats', label: 'Seats' },
]

const courseTabSlots = {
  schedule: () => h('p', { class: 'wsu-prose' }, 'Monday and Wednesday, 10:30 to 11:45.'),
  prerequisites: () => h('p', { class: 'wsu-prose' }, 'CSC 1100 with a grade of C or better.'),
  seats: () => h('p', { class: 'wsu-prose' }, '12 of 40 seats remain.'),
}

const registrationTimeline = [
  { time: 'Oct 13', datetime: '2026-10-13', title: 'Priority registration opened' },
  { time: 'Jan 11', datetime: '2027-01-11', title: 'Winter term begins' },
  { time: 'Jan 25', datetime: '2027-01-25', title: 'Last day to add or drop without a grade' },
  { time: 'Nov 8', datetime: '2027-11-08', title: 'Registration closes' },
]

const sectionTimeline = [
  { time: 'Jan 11', datetime: '2027-01-11', title: 'First day of class' },
  { time: 'Feb 19', datetime: '2027-02-19', title: 'Last day to withdraw with a W' },
  { time: 'Apr 26', datetime: '2027-04-26', title: 'Final exam' },
]

/**
 * The subscription, shown the way each surface actually presents it: a
 * terminal recording the command, a downloaded file in a window, a shared
 * link in a browser, and the result on a phone. Registration and the public
 * catalog subscribe to different feeds, so the two fixtures below use the
 * targets each page's own CodeBlock sample already names.
 */
const registrationTerminal = [
  { prompt: '$', text: 'curl -O webcal://calendar.wayne.edu/registration/ee6515.ics' },
  { prompt: '>', text: 'Downloading ee6515.ics...' },
  { prompt: '>', text: 'Done.' },
]

const sectionTerminal = [
  { prompt: '$', text: 'curl -O webcal://calendar.wayne.edu/sections/csc-2110-001.ics' },
  { prompt: '>', text: 'Downloading csc-2110-001.ics...' },
  { prompt: '>', text: 'Done.' },
]

const registrationFaq = [
  { id: 'hold', summary: 'Why do I have an advising hold?', open: true },
  { id: 'closed', summary: 'Can I register for a closed section?' },
]

const registrationFaqSlots = {
  hold: () => h('p', { class: 'wsu-prose' }, 'A hold is placed once you register for more than 12 credits.'),
  closed: () => h('p', { class: 'wsu-prose' }, 'Only with an override from the department offering it.'),
}

const catalogFaq = [
  { id: 'account', summary: 'Do I need a Wayne State account to browse the catalog?', open: true },
  { id: 'seats', summary: 'How current are the seat counts?' },
]

const catalogFaqSlots = {
  account: () => h('p', { class: 'wsu-prose' }, 'No. Anyone can search and browse.'),
  seats: () => h('p', { class: 'wsu-prose' }, 'They update every few minutes.'),
}

/**
 * Advising chat, internal template only.
 *
 * The public catalog is for anonymous browsing with no advisor relationship
 * yet, so a transcript naming a specific person has nothing honest to show
 * there. Present only where the fixture below composes the internal page.
 */
/**
 * Campus highlights carousel, public template only.
 *
 * The internal registration tool is a task someone is already in the middle
 * of; a promotional banner has nothing to say there. The publicly reachable
 * catalog is exactly the page a prospective or browsing student lands on with
 * no task yet, which is what a carousel of announcements is for.
 */
const highlights = [
  { id: 'aid', label: 'Apply for financial aid' },
  { id: 'advising', label: 'Extended advising hours' },
  { id: 'fair', label: 'Career fair, February 3' },
]

const highlightSlots = {
  aid: () => h('p', { class: 'wsu-prose' }, [
    h('strong', 'Apply for financial aid.'),
    ' The priority deadline for Fall 2027 is March 1.',
  ]),
  advising: () => h('p', { class: 'wsu-prose' }, [
    h('strong', 'Extended advising hours.'),
    ' Advising is open until 7 PM on Tuesdays this month.',
  ]),
  fair: () => h('p', { class: 'wsu-prose' }, [
    h('strong', 'Career fair, February 3.'),
    ' Meet employers from more than 40 regional companies in the Student Center.',
  ]),
}

const advisingChat = [
  {
    id: 1,
    from: 'received',
    name: 'Pat Nguyen',
    time: '9:14 AM',
    datetime: '2026-11-02T09:14',
    message: "Your advising hold clears once you're under 12 credits or I approve the overload. Which did you want to do?",
  },
  {
    id: 2,
    from: 'sent',
    name: 'You',
    time: '9:20 AM',
    datetime: '2026-11-02T09:20',
    message: 'Please approve the overload, I need CSC 2110 this term.',
    status: 'Delivered',
  },
]

const statusCell = () => ({
  'cell-status': ({ value }) => h(Badge, { variant: BADGE[value] }, () => value),
})

/**
 * The internal-application template.
 *
 * Compact bar, shield only, full-bleed — no masthead, because an internal tool
 * is not a marketing surface and a stacked masthead spends ~140px before the
 * user reaches anything they came for.
 */
const InternalApp = defineComponent({
  render() {
    return h('div', [
      h(SkipLink),
      h(
        AppShell,
        {},
        {
          ribbon: () => h(EnvRibbon, { environment: 'Staging' }),
          bar: () =>
            h(AppBar, {
              variant: 'compact',
              title: 'Course Registration',
              mark: '/assets/wayne-ui/marks/wsu-shield.svg',
              nav,
              search: true,
              searchLabel: 'Search courses and students',
              user: 'ee6515',
            }),
          sidebar: () =>
            h(
              Sidebar,
              {},
              {
                'primary-nav': () => [
                  h('li', [h('a', { class: 'wsu-sidebar__link', href: '#', 'aria-current': 'page' }, 'Term')]),
                  h('li', [h('a', { class: 'wsu-sidebar__link', href: '#' }, 'Catalog')]),
                  h('li', [h('a', { class: 'wsu-sidebar__link', href: '#' }, 'Advising')]),
                ],
                default: () => [
                  h(SidebarNav, { heading: 'Registration', items: sidebarItems }),
                  h(SidebarNav, {
                    heading: 'Records',
                    items: [{ label: 'Transcripts', href: '#', icon: 'file-text' }],
                  }),
                ],
              },
            ),
          footer: () =>
            h(Footer, {
              mark: '/assets/wayne-ui/marks/warrior-strong.svg',
              links: [
                { label: 'wayne.edu', href: 'https://wayne.edu/' },
                { label: 'Help Desk', href: 'https://tech.wayne.edu/' },
                { label: 'Accessibility', href: 'https://wayne.edu/accessibility/' },
                { label: 'Privacy and University Policies', href: 'https://wayne.edu/policies' },
              ],
            }),
          default: () => [
            h(Breadcrumbs, { items: crumbs }),
            h(
              PageHeader,
              { title: 'Select courses', subtitle: 'Winter 2027' },
              {
                actions: () => [
                  h(Button, { variant: 'outline' }, () => 'Export'),
                  h(Button, { variant: 'primary' }, () => 'Add course'),
                ],
              },
            ),

            h(TextRotate, {
              label: 'Announcements',
              items: [
                '2 seats just opened in CSC 2110.',
                'Advising hours are extended through Friday.',
                'Financial aid disbursements begin January 15.',
              ],
            }),

            h(Stat, { label: 'Credits enrolled', value: 12 }),
            h(Stat, { label: 'Holds', value: 1 }),

            h(Progress, { value: 12, max: 15, label: 'Credits enrolled toward the 15 required' }),

            h(Alert, { variant: 'warning', title: 'Advising hold' }, () => 'See an advisor.'),
            h(Alert, { variant: 'success', title: 'Tuition assessed' }, () => 'Check Academica.'),

            h(
              DataTable,
              { columns, rows, caption: 'Available courses — Winter 2027' },
              statusCell(),
            ),

            h(Tabs, { tabs: courseTabs, modelValue: 'schedule', label: 'Course details' }, courseTabSlots),

            h(Countdown, {
              target: '2027-11-08T23:59:00-05:00',
              label: 'Registration closes in',
              subject: 'Registration',
            }),

            h(Timeline, { items: registrationTimeline }),

            h(CodeBlock, {
              code: 'webcal://calendar.wayne.edu/registration/ee6515.ics',
              lang: 'webcal',
              label: 'calendar subscription link',
            }),

            h(Terminal, { label: 'Subscribing to the calendar feed', lines: registrationTerminal }),
            h(Window, { title: 'Exam prep' }, () => [
              h(Checkbox, { id: 'rg-task-1', name: 'task-1', label: 'Review lecture notes', modelValue: true }),
              h(Checkbox, { id: 'rg-task-2', name: 'task-2', label: 'Print the formula sheet' }),
              h(Checkbox, { id: 'rg-task-3', name: 'task-3', label: 'Confirm the room number' }),
              h(Input, { id: 'rg-new-task', name: 'new-task', label: 'New task', placeholder: 'Add a task' }),
              h(Button, { variant: 'primary', size: 'sm' }, () => 'Add task'),
            ]),
            h(Browser, { url: 'reg.wayne.edu/schedule/share/9f2a1c' }, () => [
              h('p', { class: 'wsu-prose' }, 'Winter 2027 registration'),
              h('p', { class: 'wsu-prose' }, 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.'),
            ]),
            h(Phone, {}, () => h('p', { class: 'wsu-prose' }, 'Next class: CSC 2110 at 10:30')),

            h(ErrorSummary, {
              errors: { reason: 'Tell us why you need this override.' },
              title: 'There is a problem',
            }),

            h(
              Card,
              { title: 'Request an override', titleId: 'override-title' },
              {
                // A real <form>, aria-labelledby pointing at the card's own
                // title, the same pattern the static template's own comment
                // documents: the form landmark and the card title are the
                // same fact rather than two names for the same thing.
                default: () =>
                  h('form', { 'aria-labelledby': 'override-title' }, [
                    h(Input, { id: 'course', label: 'Course number', name: 'course', required: true }),
                    h(Textarea, {
                      // ErrorSummary's own links a field by id: the field's
                      // id has to match the errors key below, `reason`, or
                      // the link it renders resolves to nothing.
                      id: 'reason',
                      label: 'Reason',
                      name: 'reason',
                      required: true,
                      error: 'Tell us why you need this override.',
                    }),
                    h(Select, { id: 'term', label: 'Term', name: 'term', options: ['Winter 2027'] }),
                    h(RadioGroup, {
                      id: 'contact-method',
                      label: 'How should we follow up?',
                      name: 'contact-method',
                      modelValue: 'email',
                      options: [
                        { value: 'email', label: 'Email' },
                        { value: 'phone', label: 'Phone call' },
                      ],
                    }),
                    h(Checkbox, { label: 'I have spoken with my advisor' }),
                  ]),
                footer: () => [
                  h(Button, { variant: 'primary', type: 'submit' }, () => 'Submit request'),
                  h(Button, { variant: 'ghost' }, () => 'Cancel'),
                ],
              },
            ),

            // The template's control gallery — every variant it demonstrates.
            h('div', [
              h(Button, { variant: 'accent' }, () => 'Accent'),
              h(Button, { variant: 'danger' }, () => 'Danger'),
              h(Badge, { variant: 'neutral' }, () => 'Neutral'),
              h(Badge, { variant: 'brand' }, () => 'Brand'),
              h('span', ['Press ', h(Kbd, () => 'Esc'), ' to close an open drawer or dialog']),
              h(StatusDot, { variant: 'success' }, () => 'Registration open'),
              h(Loading, { label: 'Saving changes…' }),
              h(Avatar, { name: 'Jane Rivera', size: 'sm' }),
            ]),

            h(Accordion, { items: registrationFaq }, registrationFaqSlots),

            h(Chat, { items: advisingChat, label: 'Conversation with your advisor' }),

            h(Divider, () => 'Saved plans'),

            h(
              EmptyState,
              { icon: 'book-open', message: 'No saved course plans yet.' },
              { action: () => h(Button, { variant: 'outline', size: 'sm' }, () => 'Create a plan') },
            ),

            // Notifications, a loading placeholder and a dialog. Toasts is
            // rendered empty (its landmark div renders regardless) beside a
            // standalone Toast rather than through the queue, so the fixture
            // stays synchronous; Toasts/toast-skeleton.md's real page pushes a
            // toast through the composable instead.
            h(Toasts, { label: 'Notifications' }),
            h(Toast, {
              variant: 'success',
              title: 'Saved',
              message: 'Your override request was submitted.',
            }),
            h(Skeleton, { width: '12rem', height: '1rem' }),
            h(
              Dialog,
              { title: 'Drop this course?' },
              {
                default: () => h('p', { class: 'wsu-prose' }, 'You will lose your seat in CSC 2110.'),
                footer: () => [
                  h(Button, { variant: 'danger' }, () => 'Drop course'),
                  h(Button, { variant: 'ghost' }, () => 'Cancel'),
                ],
              },
            ),
          ],
        },
      ),
    ])
  },
})

/**
 * The publicly accessible template.
 *
 * Official masthead and footer, and the expanding search — because the masthead
 * above already carries a wayne.edu field, and two search boxes side by side
 * doing different jobs is a confusing thing to put in front of someone.
 */
const PublicApp = defineComponent({
  render() {
    return h('div', [
      h(SkipLink),
      h(
        AppShell,
        {},
        {
          // A public page must be as distinguishable from live as an
          // internal one, so it carries the same non-production indicator by
          // default; see EnvRibbon.vue and apps/examples/static-html/public-app.html.
          ribbon: () => h(EnvRibbon, { environment: 'Staging' }),
          masthead: () => h(OfficialHeader),
          bar: () =>
            h(AppBar, {
              variant: 'default',
              searchVariant: 'expandable',
              title: 'Course Catalog',
              nav,
              search: true,
              searchLabel: 'Search the course catalog',
              searchHint: 'Searches this catalog, not wayne.edu. Press Command or Control plus K.',
            }),
          sidebar: () =>
            h(
              Sidebar,
              { label: 'Filters' },
              {
                'primary-nav': () => [
                  h('li', [h('a', { class: 'wsu-sidebar__link', href: '#', 'aria-current': 'page' }, 'Browse')]),
                  h('li', [h('a', { class: 'wsu-sidebar__link', href: '#' }, 'Subjects')]),
                  h('li', [h('a', { class: 'wsu-sidebar__link', href: '#' }, 'Requirements')]),
                ],
                default: () => h(SidebarNav, { heading: 'College', items: sidebarItems }),
              },
            ),
          footer: () => h(OfficialFooter),
          default: () => [
            h(Breadcrumbs, { items: crumbs.slice(0, 2) }),
            h(
              PageHeader,
              { title: 'Computer Science', subtitle: 'Winter 2027 · 34 courses' },
              { actions: () => h(Button, { variant: 'outline' }, () => 'Export') },
            ),
            h(Carousel, { slides: highlights, modelValue: 'aid', label: 'Campus highlights' }, highlightSlots),
            h(TextRotate, {
              label: 'Catalog updates',
              items: [
                '3 new sections were added this week.',
                'The add/drop deadline is February 19.',
                'Final exam schedules were posted today.',
              ],
            }),
            h(StatusDot, { variant: 'success' }, () => 'Registration open'),
            h(Loading, { label: 'Fetching more courses…' }),
            h('p', [h(Avatar, { name: 'Pat Nguyen', size: 'sm' }), ' Department advisor: Pat Nguyen']),
            h(Select, {
              id: 'catalog-term',
              label: 'Term',
              name: 'term',
              options: ['Winter 2027', 'Fall 2027'],
            }),
            h(
              DataTable,
              { columns, rows, caption: 'Computer Science courses — Winter 2027' },
              statusCell(),
            ),
            h(Tabs, { tabs: courseTabs, modelValue: 'schedule', label: 'Course details' }, courseTabSlots),
            h(Divider),
            h(Countdown, {
              target: '2027-01-18T23:59:00-05:00',
              label: 'Late registration closes in',
              subject: 'Late registration',
            }),
            h(Timeline, { items: sectionTimeline }),
            h(CodeBlock, {
              code: 'webcal://calendar.wayne.edu/sections/csc-2110-001.ics',
              lang: 'webcal',
              label: 'calendar subscription link',
            }),
            h(Terminal, { label: 'Subscribing to the section feed', lines: sectionTerminal }),
            h(Window, { title: 'Exam prep' }, () => [
              h(Checkbox, { id: 'ct-task-1', name: 'task-1', label: 'Review lecture notes', modelValue: true }),
              h(Checkbox, { id: 'ct-task-2', name: 'task-2', label: 'Print the formula sheet' }),
              h(Checkbox, { id: 'ct-task-3', name: 'task-3', label: 'Confirm the room number' }),
              h(Input, { id: 'ct-new-task', name: 'new-task', label: 'New task', placeholder: 'Add a task' }),
              h(Button, { variant: 'primary', size: 'sm' }, () => 'Add task'),
            ]),
            h(Browser, { url: 'catalog.wayne.edu/sections/csc-2110-001' }, () => [
              h('p', { class: 'wsu-prose' }, 'Winter 2027 registration'),
              h('p', { class: 'wsu-prose' }, 'CSC 2110, Computer Science I: 12 of 40 seats open.'),
            ]),
            h(Phone, {}, () => h('p', { class: 'wsu-prose' }, 'CSC 2110 meets next on Wednesday at 10:30.')),
            h(Accordion, { items: catalogFaq }, catalogFaqSlots),
            h(Pagination, { current: 1, total: 3, href: (page) => `?page=${page}` }),

            // WayneUI's own university identity: the lightweight alternative
            // to the official chrome this page uses above, shown here only so
            // the markup contract has something to check Masthead and
            // UniversityFooter's independent Vue and Blade implementations
            // against.
            h(Masthead, {
              wordmark: '/assets/wayne-ui/marks/wsu-wordmark-reverse.svg',
              links: [{ label: 'Login', href: 'https://login.wayne.edu' }],
            }),
            // Accessibility only, not the component's default legal row: the
            // OfficialFooter above already carries "Privacy and University
            // Policies" on this same page, and a second identical link is
            // confusing to tab through rather than merely redundant.
            h(UniversityFooter, {
              mark: '/assets/wayne-ui/marks/wsu-wordmark-reverse.svg',
              address: ['5057 Woodward Avenue', 'Detroit, MI 48202'],
              columns: [{
                heading: 'About',
                links: [
                  { label: 'About Wayne State', href: 'https://wayne.edu/about/' },
                  { label: 'Academica', href: 'https://academica.aws.wayne.edu/' },
                ],
              }],
              legal: [{ label: 'Accessibility', href: 'https://wayne.edu/accessibility/' }],
            }),
          ],
        },
      ),
    ])
  },
})

const FIXTURES = { internal: InternalApp, public: PublicApp }

/* ---------------------------------------------------------------- tests */

describe('the contract itself', () => {
  it('is up to date with the templates', () => {
    // Everything below compares the components against this JSON, so a stale
    // file would quietly validate them against yesterday's templates and report
    // success. Checked here rather than only in CI, because that is the run
    // where someone is actually changing a component.
    expect(() =>
      execFileSync('node', [join(ROOT, 'scripts', 'extract-contract.mjs'), '--check'], {
        cwd: ROOT,
        stdio: 'pipe',
      }),
    ).not.toThrow()
  })
})

describe.each(Object.entries(contract.templates))('%s template', (name, spec) => {
  const render = () => mountInPage(FIXTURES[name]).element

  it('emits every class the template uses', () => {
    const emitted = classesInDom(render())
    const required = spec.classes.filter((className) => !PAGE_AUTHORED.has(className))

    expect(required.filter((className) => !emitted.has(className)).sort()).toEqual([])
  })

  it('emits every data attribute the shared runtime binds to', () => {
    const emitted = dataAttributesInDom(render())

    // These are the whole behavioral contract with wayne-ui-css/theme. Drop one
    // and the markup still looks right while the drawer, the theme toggle or the
    // search shortcut quietly stops working.
    expect(spec.dataAttributes.filter((attribute) => !emitted.has(attribute)).sort()).toEqual([])
  })

  it('uses the same tag and ARIA for every component in the contract', () => {
    const root = render()

    for (const [componentClass, expected] of Object.entries(spec.components)) {
      const actual = componentShape(root, componentClass)

      // A <nav> that becomes a <div> loses its landmark, and the page still
      // looks identical — which is exactly why the tag is in the contract.
      expect({ [componentClass]: actual.tags }).toEqual({ [componentClass]: expected.tags })

      const missing = expected.a11y.filter((attribute) => !actual.a11y.includes(attribute))
      expect({ [componentClass]: missing }).toEqual({ [componentClass]: [] })
    }
  })

  it('points every href, src, for and ARIA reference at the same target the template does', () => {
    const root = render()
    const actualLinks = computeLinks(root, Object.keys(spec.components))

    for (const [componentClass, expected] of Object.entries(spec.components)) {
      const expectedLinks = expected.links ?? {}
      const actual = actualLinks[componentClass] ?? {}

      for (const [attr, rule] of Object.entries(expectedLinks)) {
        const actualRule = actual[attr] ?? {}

        // An href or src with a URI scheme is a destination in its own
        // right: the value is the whole point, so every one the template
        // uses has to appear here too. A page may contain more than the
        // template does (this fixture's error summary links a second field
        // the static demo does not), so extra targets are not flagged, the
        // same "subset, never fewer" rule the class and a11y checks already
        // use.
        if (rule.external) {
          const actualExternal = actualRule.external ?? []
          const missing = rule.external.filter((value) => !actualExternal.includes(value))
          expect({ [componentClass]: { [attr]: missing } }).toEqual({
            [componentClass]: { [attr]: [] },
          })
        }

        // An in-app route, a relative asset path, or this project's "#"
        // placeholder link is allowed to differ between the static template
        // and a real application, so only presence is compared here: this is
        // exactly the check that would have caught HandleWayneUi emitting
        // `url` where the Vue chrome reads `href` and rendering an anchor
        // with the attribute missing or empty.
        if (rule.route) {
          const hasSomething = Boolean(
            actualRule.route || actualRule.external?.length || actualRule.ref?.length,
          )
          expect({ [componentClass]: { [attr]: hasSomething } }).toEqual({
            [componentClass]: { [attr]: true },
          })
        }

        // for, aria-controls, aria-describedby, aria-labelledby, headers, and
        // a fragment href like "#main", point at an id. The id string itself
        // is allowed to differ per render, generated ids are not stable
        // across implementations, so what has to match is the kind of
        // element every reference the template makes resolves to, and again
        // as a subset: this fixture's error summary also links a checkbox's
        // input, a second kind of target the static template never shows.
        if (rule.ref) {
          const actualRef = actualRule.ref ?? []
          const missing = rule.ref.filter((tag) => !actualRef.includes(tag))
          expect({ [componentClass]: { [attr]: missing } }).toEqual({
            [componentClass]: { [attr]: [] },
          })
        }
      }
    }

    // A reference that resolves to nothing is a defect regardless of what the
    // template does, checked for every component this page renders, not only
    // the ones the contract records a rule for.
    for (const [componentClass, attrs] of Object.entries(actualLinks)) {
      for (const [attr, rule] of Object.entries(attrs)) {
        expect({ [componentClass]: { [attr]: rule.refBroken ?? false } }).toEqual({
          [componentClass]: { [attr]: false },
        })
      }
    }
  })

  it('keeps the landmarks that make the shell navigable', () => {
    const root = render()

    expect(root.querySelector('.wsu-skip-link')).not.toBeNull()

    const main = root.querySelector('main#main')
    expect(main).not.toBeNull()
    // Without tabindex the skip link scrolls but does not move focus.
    expect(main.getAttribute('tabindex')).toBe('-1')

    // `lang` belongs to the host document rather than to any component, so the
    // contract records it and the application supplies it.
    expect(spec.landmarks.lang).toBe(true)

    for (const landmark of root.querySelectorAll('nav')) {
      expect(
        landmark.hasAttribute('aria-label') || landmark.hasAttribute('aria-labelledby'),
      ).toBe(true)
    }
  })

  it('invents no classes the rest of the system does not already use', () => {
    const emitted = classesInDom(render())

    // A BEM block root can legitimately carry no rules of its own —
    // `.wsu-pagination` is a hook for the page's own spacing — so a class also
    // counts as known if the contract records it.
    const known = new Set([...definedClasses, ...spec.classes])

    expect([...emitted].filter((className) => !known.has(className)).sort()).toEqual([])
  })
})

describe('settled decisions', () => {
  it('gives internal applications one compact bar and no masthead', () => {
    const root = mountInPage(InternalApp).element

    expect(root.querySelector('.wsu-app-bar').classList).toContain(
      contract.decisions.internal.chrome,
    )
    expect(contract.decisions.internal.hasOfficialMasthead).toBe(false)
    expect(root.querySelector('.wsuheader')).toBeNull()
    expect(root.querySelector('.wsu-masthead')).toBeNull()

    // The inline field with a row that opens beneath the bar at narrow widths.
    expect(root.querySelector('.wsu-app-bar__search--expandable')).toBeNull()
    expect(root.querySelector('.wsu-app-bar__search-row')).not.toBeNull()
  })

  it('gives public applications the official chrome and an expanding search', () => {
    const root = mountInPage(PublicApp).element

    expect(contract.decisions.public.hasOfficialMasthead).toBe(true)
    // The real @waynestate components, not a copy of their markup.
    expect(root.querySelector('.wsuheader')).not.toBeNull()
    expect(root.querySelector('.wsufooter')).not.toBeNull()

    const search = root.querySelector('.wsu-app-bar__search')
    expect(search.classList).toContain('wsu-app-bar__search--expandable')
    expect(search.hasAttribute('data-wsu-search-expand')).toBe(true)
    expect(root.querySelector('.wsu-app-bar__search-row')).toBeNull()
  })

  it('leaves the official chrome unstyled by this package', () => {
    const root = mountInPage(PublicApp).element
    const header = root.querySelector('.wsuheader')

    // The scoped styles are stripped at build time, so no scope id is generated
    // and the vendored header.css in wayne-ui-css matches by class name alone.
    // A data-v-* attribute here would mean the official chrome only rendered
    // correctly when it came from Vue.
    const scoped = [...header.attributes].filter((a) => a.name.startsWith('data-v-'))
    expect(scoped).toEqual([])
  })
})
