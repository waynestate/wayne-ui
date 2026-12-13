<script setup>
/**
 * The overview page: what the old landing page said, kept whole. The front page moved to Home.vue.
 *
 * Ten seconds is the budget: what this is, who it is for, and which of the
 * four paths is yours. Everything on it that could be a claim is a measured
 * number instead, taken from the generated data rather than typed here.
 */
import { computed } from 'vue'
import {
  Alert,
  Badge,
  Button,
  Card,
  DataTable,
  Icon,
  Sidebar,
  SidebarNav,
  Stat,
} from '@waynestate/wayne-ui-vue'

import SiteShell from '../components/SiteShell.vue'
import CodeBlock from '../components/CodeBlock.vue'
import PrimaryNav from '../components/PrimaryNav.vue'
import { DOCS, navFor, PATHS, REPO } from '../lib/site.mjs'
import { MATRIX } from '../lib/gates.mjs'
import tokens from '../generated/tokens.json'
import gallery from '../generated/gallery-summary.json'
import highlighted from '../generated/paths.json'

const nav = navFor('/overview/')

/**
 * This page's own table of contents.
 *
 * The home page had no sidebar at all, which is also why it had no drawer: an
 * `<AppBar>` with nothing for its menu button to open renders no button, and
 * below 768px an address bar was the only way to reach another page. A
 * Sidebar gives it the drawer every other page already has, and it needs
 * content of its own beyond the primary navigation so the docked column at
 * and above 768px is not an empty strip of background color.
 */
const sections = [
  {
    heading: 'On this page',
    items: [
      { label: 'This page is the demo', href: '#show' },
      { label: 'Pick the path you are already on', href: '#paths' },
      { label: 'Two templates, both applications', href: '#templates' },
      { label: 'What is actually enforced', href: '#gates' },
      { label: 'Why?', href: '#why' },
    ],
  },
]

/**
 * The comparison the story is making, pulled out of the prose.
 *
 * Every figure on the left comes from the 1.x repository rather than from
 * memory. The right side is deliberately not a boast: two of these rows say
 * only that the thing can now be updated, which is the whole argument.
 */
const CHANGED = [
  { what: 'Consumer paths', then: 'One, and only if you were on Laravel', now: 'Four, from one set of markup' },
  {
    what: 'Front end dependencies',
    then: 'Bootstrap 3.2.0 and jQuery 1.11.1, copied in and frozen there',
    now: 'Tailwind and daisyUI, declared and updated like anything else',
  },
  { what: 'The university masthead', then: 'A copy, pasted once in 2017', now: 'A dependency, updated when they update it' },
  { what: 'Accessibility', then: 'Asserted', now: 'Measured every release, in both themes' },
  { what: 'Last functional change', then: '2019', now: 'This release' },
]

/**
 * The figures under the hero.
 *
 * Every one is read out of a generated file. If the palette gains a color or
 * a component is added, this row changes without anyone editing it, and it
 * cannot say something the build did not measure.
 *
 * The accessibility figure is `MATRIX.browserTests`, not `MATRIX.total`: it is
 * what `pnpm test:a11y` and `pnpm test:showcase` between them report, one entry
 * per assertion across every page, both themes and three widths. `MATRIX.total`
 * adds the 48 visual
 * regression snapshots on top of that, which is a real number but not an
 * accessibility test; it is a screenshot diff of the chrome, gated by a
 * separate command, `pnpm test:visual`. The two were being added together and
 * both handed the single label "accessibility tests", which is what made 465
 * and 743 look like a contradiction instead of two different totals.
 */
const facts = computed(() => [
  { value: '4', label: 'consumer paths, one set of markup' },
  { value: String(gallery.counts.components), label: 'components in the gallery' },
  { value: String(tokens.counts.pairs), label: 'color pairings measured every build' },
  { value: `${tokens.facts.greenOnWhite}:1`, label: 'brand green on white, gated in CI' },
  { value: String(MATRIX.browserTests), label: 'accessibility tests, none allowed to fail' },
])

const courses = [
  { course: 'CSC 2110', title: 'Computer Science I', credits: 4, seats: '12 of 40', status: 'Open' },
  { course: 'MAT 2010', title: 'Calculus I', credits: 4, seats: '0 of 35', status: 'Closed' },
  { course: 'ENG 3050', title: 'Technical Communication', credits: 3, seats: '4 of 25', status: 'Waitlist' },
]

const columns = [
  { key: 'course', label: 'Course', sortable: true },
  { key: 'title', label: 'Title', sortable: true },
  { key: 'credits', label: 'Credits', sortable: true },
  { key: 'seats', label: 'Seats' },
  { key: 'status', label: 'Status' },
]

const badgeFor = (status) =>
  ({ Open: 'success', Closed: 'danger', Waitlist: 'accent' })[status] ?? 'neutral'
</script>

<template>
  <SiteShell current="/overview/">
    <template #sidebar>
      <Sidebar label="Sections">
        <template #primary-nav>
          <PrimaryNav :items="nav" />
        </template>
        <SidebarNav
          v-for="group in sections"
          :key="group.heading"
          :heading="group.heading"
          :items="group.items"
        />
      </Sidebar>
    </template>

    <div class="site-hero">
      <p>
        <Badge variant="brand">WayneUI 2.0</Badge>
      </p>

      <h1 class="site-hero__title">The design system for C&amp;IT internal applications.</h1>

      <p class="site-hero__lede">
        One set of brand tokens, one set of components, four ways to use them, and an
        accessibility bar the pipeline enforces rather than a README claims. It replaces the
        Bootstrap 3 and jQuery package that has been in these applications since 2017.
      </p>

      <div class="site-hero__actions">
        <Button variant="primary" as="a" :href="`${DOCS}/guide/static-html`">
          Start in five minutes
          <Icon name="chevron-right" />
        </Button>
        <Button variant="outline" as="a" href="/components/">See every component</Button>
        <Button variant="ghost" as="a" :href="REPO">
          <Icon name="external-link" />
          Repository
        </Button>
      </div>

      <dl class="site-facts">
        <div v-for="fact in facts" :key="fact.label" class="site-facts__item">
          <dt>{{ fact.label }}</dt>
          <dd>{{ fact.value }}</dd>
        </div>
      </dl>
    </div>

    <!--
      The first thing after the hero is the system doing its job, not a
      paragraph about the system doing its job. Everything in this block is a
      real component from @waynestate/wayne-ui-vue with no wrapper of any kind.
    -->
    <section class="site-section" aria-labelledby="show">
      <h2 id="show">This page is the demo</h2>
      <p class="site-section__lede">
        Every control below is the shipped component, rendered here. There is no screenshot
        anywhere on this site. Switch the theme in the bar and watch it hold, or narrow the
        window to 320 pixels.
      </p>

      <div class="site-grid" style="margin-block-end: var(--wsu-space-6)">
        <Stat label="Credits enrolled" value="12" />
        <Stat label="Credits required" value="15" />
        <Stat label="Holds" value="1" />
        <Stat label="Waitlisted" value="2" />
      </div>

      <Alert variant="warning" title="Advising hold">
        You must meet with an advisor before registering for more than 12 credits.
      </Alert>

      <div style="margin-block: var(--wsu-space-6)">
        <DataTable caption="Available courses, Winter 2027" :columns="columns" :rows="courses">
          <template #cell-status="{ row }">
            <Badge :variant="badgeFor(row.status)">{{ row.status }}</Badge>
          </template>
        </DataTable>
      </div>

      <div class="site-row">
        <Button variant="primary">Add course</Button>
        <Button variant="outline">Export</Button>
        <Button variant="ghost">Cancel</Button>
        <Button variant="danger">Drop course</Button>
        <Badge variant="success">Open</Badge>
        <Badge variant="accent">Waitlist</Badge>
        <Badge variant="danger">Closed</Badge>
      </div>
    </section>

    <!-- ================================================== four paths -->
    <section class="site-section" aria-labelledby="paths">
      <h2 id="paths">Pick the path you are already on</h2>
      <p class="site-section__lede">
        WayneUI does not ask an application to change how it is built. All four paths emit the
        same classes, the same ARIA and the same data-wsu-* hooks, because all four are tested
        against the same extracted markup contract rather than against anyone's memory.
      </p>

      <div class="site-grid site-grid--wide">
        <Card v-for="path in PATHS" :key="path.id" :title="path.title" :title-level="3">
          <p>{{ path.lede }}</p>
          <p class="site-inline-code">{{ path.install }}</p>
          <CodeBlock
            :html="highlighted[path.id]"
            :source="path.code"
            :label="`${path.title} example`"
          />
          <template #footer>
            <Button variant="outline" as="a" :href="`${DOCS}${path.guide}`">
              {{ path.title }} guide
              <Icon name="chevron-right" />
            </Button>
          </template>
        </Card>
      </div>
    </section>

    <!-- =================================================== templates -->
    <section class="site-section" aria-labelledby="templates">
      <h2 id="templates">Two templates, both of them applications</h2>
      <p class="site-section__lede">
        The difference is who can reach the page, and therefore how much university identity it
        carries. Not what the page is for.
      </p>

      <div class="site-grid site-grid--wide">
        <Card title="Internal" :title-level="3">
          <p>
            Compact bar, shield only, full width. The bar collapsed from about 140 pixels of
            chrome to 89 by dropping the marketing masthead an internal tool has no use for.
          </p>
          <dl class="site-dl">
            <dt>Stylesheet</dt>
            <dd><code class="site-inline-code">wayne-ui.css</code></dd>
            <dt>Search</dt>
            <dd>Inline in the bar</dd>
          </dl>
          <template #footer>
            <Button variant="outline" as="a" href="/templates/#internal">Open the template</Button>
          </template>
        </Card>

        <Card title="Publicly accessible" :title-level="3">
          <p>
            The real wayne.edu masthead and footer, from
            <code class="site-inline-code">@waynestate/wsuheader</code> and
            <code class="site-inline-code">@waynestate/wsufooter</code>, consumed as dependencies
            and never copied into a view.
          </p>
          <dl class="site-dl">
            <dt>Stylesheet</dt>
            <dd><code class="site-inline-code">wayne-ui-official.css</code></dd>
            <dt>Search</dt>
            <dd>Expanding, because the masthead already has one</dd>
          </dl>
          <template #footer>
            <Button variant="outline" as="a" href="/templates/#public">Open the template</Button>
          </template>
        </Card>
      </div>
    </section>

    <!-- ================================================ what is real -->
    <section class="site-section" aria-labelledby="gates">
      <h2 id="gates">What is actually enforced</h2>
      <p class="site-section__lede">
        These are pipeline jobs, not intentions. Nothing in the accessibility stages is
        <code class="site-inline-code">allow_failure</code>, and no job downgrades a violation to
        a warning.
      </p>

      <div class="site-grid">
        <Card title="Contrast" :title-level="3">
          <p class="site-gate__figure">{{ tokens.counts.pairs }} pairings</p>
          <p>
            Declared on the tokens themselves and read back by the tests, so a color added
            without a declaration is a color that escapes the gate.
            {{ tokens.counts.aaa }} of them are held to 7:1.
          </p>
        </Card>

        <Card title="axe-core" :title-level="3">
          <p class="site-gate__figure">Zero violations</p>
          <p>
            8 pages, 2 themes, 3 viewport widths. 320, 768 and 1440, which is also 1280 at 400%
            zoom.
          </p>
        </Card>

        <Card title="Lighthouse" :title-level="3">
          <p class="site-gate__figure">100</p>
          <p>Not 95, and not "no regressions since last time". A score below 100 stops the build.</p>
        </Card>

        <Card title="Markup contract" :title-level="3">
          <p class="site-gate__figure">{{ gallery.counts.classesInContract }} classes</p>
          <p>
            Extracted from the two static templates. Vue, Blade and the framework-free PHP
            helpers are all tested against that file rather than against each other.
          </p>
        </Card>
      </div>

      <p style="margin-block-start: var(--wsu-space-6)">
        <Button variant="primary" as="a" href="/accessibility/">
          The numbers in full
          <Icon name="chevron-right" />
        </Button>
      </p>
    </section>

    <!-- ================================================== why -->
    <section class="site-section" aria-labelledby="why">
      <h2 id="why">Why?</h2>
      <div class="site-prose">
        <p>
          The WayneUI before this one was written in 2017, as a Laravel package. It gave an
          application a Wayne State look without every team building one, and it worked. It is
          still running in production today.
        </p>
        <p>
          It shipped Bootstrap 3.2.0 and jQuery 1.11.1, both released in 2014, vendored as
          minified copies and committed. It had one consumer path, so a team not on Laravel could
          not use it at all. Twenty six commits across four years, and the last functional change
          was in 2019.
        </p>
        <p>
          That is the problem, and it is not that the package was old. It stopped in 2019 and the
          applications standing on it did not. Bootstrap 3 reached end of life, the university
          masthead was redesigned, the accessibility guidelines moved twice, and every one of
          those happened to applications with no way to receive the change. The masthead is the
          clearest case: pasted in once and never synced, it still carried an Internet Explorer 9
          filter years after Internet Explorer was gone, showing an identity the university had
          already replaced.
        </p>
        <p>
          So this is a rewrite rather than an upgrade. There is no compatibility shim and
          migrating is real work, because carrying the old class names forward would have meant
          carrying the reasons they were wrong.
        </p>
      </div>

      <table class="site-changed">
        <caption class="wsu-sr-only">What changed between the 2017 package and this one</caption>
        <thead>
          <tr>
            <th scope="col"><span class="wsu-sr-only">What</span></th>
            <th scope="col">2017 to 2019</th>
            <th scope="col">Now</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in CHANGED" :key="row.what">
            <th scope="row">{{ row.what }}</th>
            <td class="site-changed__then" data-side="Then">{{ row.then }}</td>
            <td class="site-changed__now" data-side="Now">{{ row.now }}</td>
          </tr>
        </tbody>
      </table>
    </section>
  </SiteShell>
</template>
