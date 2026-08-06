<script setup>
/**
 * The publicly reachable application template.
 *
 * Still an APPLICATION template. Both WayneUI templates are. The difference is
 * only who can reach them, and therefore how much university identity they
 * carry:
 *
 *   internal   compact bar, WSU shield, full-bleed        Registration.vue
 *   public     official wayne.edu header and footer       this file
 *
 * Everything else is the same. In particular both have application-level search,
 * because searching the application's own records is a requirement either way.
 * The wayne.edu search inside the official header is a different control with a
 * different job: it searches the university website, not this catalog. That is
 * why this page's search rests as an icon and grows when it is reached for. Two
 * fields side by side, doing different jobs and looking identical, is a
 * confusing thing to put in front of someone.
 *
 * The masthead and footer are the real @waynestate components, consumed as
 * dependencies. They are not ours to fork or restyle.
 */
import { computed, ref } from 'vue'
import { Link, router } from '@inertiajs/vue3'
import {
  Accordion,
  AppBar,
  AppShell,
  Avatar,
  Badge,
  Breadcrumbs,
  Browser,
  Button,
  Carousel,
  Checkbox,
  CodeBlock,
  Countdown,
  DataTable,
  Divider,
  EnvRibbon,
  Icon,
  Input,
  Loading,
  Masthead,
  OfficialFooter,
  OfficialHeader,
  PageHeader,
  Select,
  Pagination,
  Phone,
  Sidebar,
  SidebarNav,
  SkipLink,
  StatusDot,
  Tabs,
  Terminal,
  TextRotate,
  Timeline,
  UniversityFooter,
  Window,
} from '@waynestate/wayne-ui-vue'

import { toCrumbs, toGroups, toLinks } from '../chrome.js'

const props = defineProps({
  wayneUi: { type: Object, required: true },
  courses: { type: Array, default: () => [] },
  total: { type: Number, default: 0 },
  page: { type: Number, default: 1 },
  pages: { type: Number, default: 1 },
})

const crumbs = computed(() => toCrumbs(props.wayneUi.breadcrumbs))
const primary = computed(() => toLinks(props.wayneUi.nav?.primary))
const filters = computed(() => toGroups(props.wayneUi.nav?.sidebar))

const query = ref('')
const term = ref('Winter 2027')

/**
 * Public template only: a prospective or browsing student has no task open
 * yet, which is what a promotional carousel is for. The internal registration
 * page, Registration.vue, is somebody already in the middle of one, which has
 * nothing for a carousel to say.
 */
const highlight = ref('aid')
const highlights = [
  { id: 'aid', label: 'Apply for financial aid' },
  { id: 'advising', label: 'Extended advising hours' },
  { id: 'fair', label: 'Career fair, February 3' },
]

const courseTab = ref('schedule')
const courseTabs = [
  { id: 'schedule', label: 'Schedule' },
  { id: 'prerequisites', label: 'Prerequisites' },
  { id: 'seats', label: 'Seats' },
]

const sectionTimeline = [
  { time: 'Jan 11', datetime: '2027-01-11', title: 'First day of class' },
  { time: 'Feb 19', datetime: '2027-02-19', title: 'Last day to withdraw with a W' },
  { time: 'Apr 26', datetime: '2027-04-26', title: 'Final exam' },
]

const faqItems = [
  { id: 'account', summary: 'Do I need a Wayne State account to browse the catalog?', open: true },
  { id: 'seats', summary: 'How current are the seat counts?' },
]

const columns = [
  { key: 'course', label: 'Course', sortable: true },
  { key: 'title', label: 'Title' },
  { key: 'credits', label: 'Credits' },
  { key: 'seats', label: 'Seats' },
  { key: 'status', label: 'Status' },
]

const badge = { Open: 'success', Closed: 'danger', Waitlist: 'accent' }

/**
 * Real URLs, so the pager renders anchors.
 *
 * A page of a catalog is a location: it can be linked to, opened in a new tab
 * and bookmarked. Rendering buttons here would take all three away, and the page
 * number would exist only in this tab's memory.
 */
const hrefFor = (page) => `/catalog?page=${page}`

function visit(page) {
  router.visit(hrefFor(page), { preserveScroll: true })
}
</script>

<template>
  <SkipLink />

  <AppShell>
    <!--
      Non-production indicator. Blade's app-shell carries this by default on
      the public template; this page is the Vue rendering of the same
      template and must carry the same warning, or a Citadel review
      environment reached through here would look indistinguishable from the
      live catalog. See Registration.vue for the internal template's copy of
      this exact block: one pattern, not two independently maintained ones.
    -->
    <template #ribbon>
      <EnvRibbon
        v-if="wayneUi.environment.ribbon"
        :environment="wayneUi.environment.name"
        :label="wayneUi.environment.label"
      />
    </template>

    <template #masthead>
      <OfficialHeader />
    </template>

    <!-- The application's own bar, beneath the university header. -->
    <template #bar>
      <AppBar
        v-model:search-query="query"
        variant="default"
        title="Course Catalog"
        title-href="/catalog"
        search
        search-variant="expandable"
        search-label="Search the course catalog"
        search-placeholder="Search courses and subjects"
        search-hint="Searches this catalog, not wayne.edu. Press Command or Control plus K."
      >
        <template #nav>
          <Link
            v-for="item in primary"
            :key="item.href + item.label"
            class="wsu-app-bar__item"
            :href="item.href"
            :aria-current="item.current ? 'page' : undefined"
          >{{ item.label }}</Link>
        </template>
      </AppBar>
    </template>

    <!--
      `sidebarEnabled` is what `config('wayne-ui.sidebar.enabled')` resolves
      to on the server; an Inertia layout that ignores it renders the sidebar
      and its drawer even when the application has switched them off, an
      empty column with a toggle that opens nothing. See the guide's own
      reference layout for the same `v-if`.
    -->
    <template v-if="wayneUi.nav.sidebarEnabled" #sidebar>
      <!--
        AppBar's own nav is hidden below the medium breakpoint, and the
        drawer is the only place left to reach it there, so `primary`, the
        same list `#nav` above already resolved, is repeated in the
        `primary-nav` slot. Sidebar hides its own copy again once it docks.
      -->
      <Sidebar label="Filters">
        <template #primary-nav>
          <li v-for="item in primary" :key="item.href + item.label">
            <Link class="wsu-sidebar__link" :href="item.href" :aria-current="item.current ? 'page' : undefined">
              {{ item.label }}
            </Link>
          </li>
        </template>

        <SidebarNav
          v-for="group in filters"
          :key="group.heading"
          :heading="group.heading"
          :items="group.items"
          :link-as="Link"
        />
      </Sidebar>
    </template>

    <template #footer>
      <OfficialFooter />
    </template>

    <Breadcrumbs :items="crumbs" :link-as="Link" />

    <PageHeader :title="wayneUi.app.heading" :subtitle="wayneUi.app.subheading">
      <template #actions>
        <Button variant="outline"><Icon name="download" />Export</Button>
      </template>
    </PageHeader>

    <Carousel v-model="highlight" class="highlights" label="Campus highlights" :slides="highlights">
      <template #aid>
        <p class="wsu-prose"><strong>Apply for financial aid.</strong> The priority deadline for Fall 2027 is March 1.</p>
      </template>
      <template #advising>
        <p class="wsu-prose"><strong>Extended advising hours.</strong> Advising is open until 7 PM on Tuesdays this month.</p>
      </template>
      <template #fair>
        <p class="wsu-prose"><strong>Career fair, February 3.</strong> Meet employers from more than 40 regional companies in the Student Center.</p>
      </template>
    </Carousel>

    <TextRotate
      class="count"
      label="Catalog updates"
      :items="[
        '3 new sections were added this week.',
        'The add/drop deadline is February 19.',
        'Final exam schedules were posted today.',
      ]"
    />

    <!-- Announced as it changes, so a screen reader user knows a filter returned
         something without going to look for results that are not there. -->
    <p class="wsu-field__hint count" role="status">
      Showing {{ courses.length }} of {{ total }} courses
    </p>

    <StatusDot variant="success">Registration open</StatusDot>

    <Loading label="Fetching more courses…" />

    <p><Avatar name="Pat Nguyen" size="sm" /> Department advisor: Pat Nguyen</p>

    <Select
      id="catalog-term"
      v-model="term"
      label="Term"
      name="term"
      :options="['Winter 2027', 'Fall 2027']"
    />

    <DataTable :columns="columns" :rows="courses" caption="Computer Science courses, Winter 2027">
      <template #cell-status="{ value }">
        <Badge :variant="badge[value]">{{ value }}</Badge>
      </template>
    </DataTable>

    <Tabs class="catalog-tabs" :tabs="courseTabs" v-model="courseTab" label="Course details">
      <template #schedule><p class="wsu-prose">Monday and Wednesday, 10:30 to 11:45.</p></template>
      <template #prerequisites><p class="wsu-prose">CSC 1100 with a grade of C or better.</p></template>
      <template #seats><p class="wsu-prose">12 of 40 seats remain.</p></template>
    </Tabs>

    <Divider class="catalog-divider" />

    <Countdown
      class="section"
      target="2027-01-18T23:59:00-05:00"
      label="Late registration closes in"
      subject="Late registration"
    />

    <h2 class="section">Key dates for this section</h2>
    <Timeline class="section" :items="sectionTimeline" />

    <p class="wsu-prose section">Subscribe to these dates in your own calendar app:</p>
    <CodeBlock
      class="section"
      lang="webcal"
      label="calendar subscription link"
      code="webcal://calendar.wayne.edu/sections/csc-2110-001.ics"
    />

    <h2 class="section">What subscribing looks like</h2>
    <Terminal
      class="section"
      label="Subscribing to the section feed"
      :lines="[
        { prompt: '$', text: 'curl -O webcal://calendar.wayne.edu/sections/csc-2110-001.ics' },
        { prompt: '>', text: 'Downloading csc-2110-001.ics...' },
        { prompt: '>', text: 'Done.' },
      ]"
    />
    <Window class="section" title="Exam prep">
      <div style="inline-size: 100%; box-sizing: border-box; padding: var(--wsu-space-6) var(--wsu-space-4)">
        <p style="margin: 0 0 var(--wsu-space-3); font-weight: var(--wsu-font-weight-bold)">Before the exam</p>
        <div style="display: grid; gap: var(--wsu-space-1); margin-block-end: var(--wsu-space-3)">
          <Checkbox id="ct-task-1" name="task-1" label="Review lecture notes" :model-value="true" />
          <Checkbox id="ct-task-2" name="task-2" label="Print the formula sheet" />
          <Checkbox id="ct-task-3" name="task-3" label="Confirm the room number" />
        </div>
        <Input id="ct-new-task" name="new-task" label="New task" placeholder="Add a task" />
        <Button variant="primary" size="sm" style="margin-block-start: var(--wsu-space-2)">Add task</Button>
      </div>
    </Window>
    <Browser class="section" url="catalog.wayne.edu/sections/csc-2110-001">
      <div style="inline-size: 100%; box-sizing: border-box; padding: var(--wsu-space-6) var(--wsu-space-4)">
        <p style="margin: 0 0 var(--wsu-space-3); font-weight: var(--wsu-font-weight-bold); font-size: var(--wsu-font-size-lg)">Winter 2027 registration</p>
        <p class="wsu-prose" style="margin: 0 0 var(--wsu-space-3)">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
        <p class="wsu-prose">Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>
      </div>
    </Browser>
    <Phone class="section">
      <p class="wsu-prose" style="padding: var(--wsu-space-4)">CSC 2110 meets next on Wednesday at 10:30.</p>
    </Phone>

    <h2 class="section">Frequently asked questions</h2>
    <Accordion class="section" :items="faqItems">
      <template #account><p class="wsu-prose">No. Anyone can search and browse. Signing in is only required to register for a section.</p></template>
      <template #seats><p class="wsu-prose">They update from the registration system every few minutes, so a seat shown as open can fill before you submit.</p></template>
    </Accordion>

    <Pagination
      class="pager"
      :current="page"
      :total="pages"
      :href="hrefFor"
      label="Catalog pages"
      @change="visit"
    />

    <!--
      WayneUI's own university identity: the lightweight alternative to the
      official chrome this page uses above, shown here only so the markup
      contract has something to check Masthead and UniversityFooter's
      independent Vue and Blade implementations against.
    -->
    <h2 class="section">WayneUI's own university identity</h2>
    <p class="wsu-prose section">An alternative to the official chrome above, for a page that wants the university lockup without the full official header and footer:</p>

    <Masthead
      wordmark="/vendor/wayne-ui/marks/wsu-wordmark-reverse.svg"
      :links="[{ label: 'Login', href: 'https://login.wayne.edu' }]"
    />
    <!-- Accessibility only, not the component's default legal row: the
         official footer above already carries "Privacy and University
         Policies" on this same page, and a second identical link is
         confusing to tab through rather than merely redundant. -->
    <UniversityFooter
      class="section"
      mark="/vendor/wayne-ui/marks/wsu-wordmark-reverse.svg"
      :address="['5057 Woodward Avenue', 'Detroit, MI 48202']"
      :columns="[{ heading: 'About', links: [
        { label: 'About Wayne State', href: 'https://wayne.edu/about/' },
        { label: 'Academica', href: 'https://academica.aws.wayne.edu/' },
      ] }]"
      :legal="[{ label: 'Accessibility', href: 'https://wayne.edu/accessibility/' }]"
    />
  </AppShell>
</template>

<style scoped>
.highlights {
  margin-block-end: var(--wsu-space-6);
}

.count {
  margin-block-end: var(--wsu-space-4);
}

.pager {
  margin-block-start: var(--wsu-space-6);
}

.catalog-divider {
  margin-block: var(--wsu-space-6);
}

.catalog-tabs {
  margin-block-end: var(--wsu-space-6);
  max-inline-size: 34rem;
}

.section {
  margin-block-end: var(--wsu-space-6);
}
</style>
