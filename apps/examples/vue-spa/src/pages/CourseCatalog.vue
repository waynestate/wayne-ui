<script setup>
/**
 * The publicly accessible application template.
 *
 * The Vue rendering of apps/examples/static-html/public-app.html.
 *
 * This is still an APPLICATION template. Both WayneUI templates are. The
 * difference is only who can reach them, and therefore how much university
 * identity they carry:
 *
 *   internal      compact bar, shield only, full-bleed   (CourseRegistration)
 *   public        official wayne.edu header and footer   (this file)
 *
 * Everything else is the same. In particular both have application-level
 * search, because searching the app's own records is a requirement either way.
 * The wayne.edu search inside the official header is a different control with a
 * different job: it searches the university website, not this application.
 * That is why this page's search rests as an icon and grows when reached for.
 * Two fields side by side, doing different jobs and looking identical, is a
 * confusing thing to put in front of someone.
 *
 * The masthead and footer are the real @waynestate components, consumed as
 * dependencies. They are not ours to fork or restyle.
 */
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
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
  Window,
} from '@waynestate/wayne-ui-vue'

const query = ref('')
const term = ref('Winter 2027')

/**
 * Public template only: a prospective or browsing student has no task open
 * yet, which is what a promotional carousel is for. CourseRegistration.vue
 * is somebody already in the middle of one, which has nothing for a
 * carousel to say.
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
const page = ref(1)

const filters = [
  {
    heading: 'College',
    items: [
      { label: 'All colleges', href: '#', icon: 'book-open', current: true },
      { label: 'Engineering', href: '#', icon: 'building-2' },
      { label: 'Liberal Arts', href: '#', icon: 'graduation-cap' },
    ],
  },
  {
    heading: 'Term',
    items: [
      { label: 'Winter 2027', href: '#', icon: 'calendar' },
      { label: 'Fall 2027', href: '#', icon: 'calendar' },
    ],
  },
]

const crumbs = [{ label: 'Catalog', href: '#' }, { label: 'Computer Science' }]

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

const courses = [
  { course: 'CSC 1100', title: 'Problem Solving and Programming', credits: 3, seats: '31 of 60', status: 'Open' },
  { course: 'CSC 2110', title: 'Computer Science I', credits: 4, seats: '12 of 40', status: 'Open' },
  { course: 'CSC 2200', title: 'Computer Science II', credits: 4, seats: '0 of 35', status: 'Closed' },
  { course: 'CSC 3100', title: 'Data Structures', credits: 4, seats: '4 of 30', status: 'Waitlist' },
]

const badge = { Open: 'success', Closed: 'danger', Waitlist: 'accent' }
</script>

<template>
  <SkipLink />

  <AppShell>
    <!--
      Non-production indicator. A public page must be as distinguishable from
      live as an internal one, so it carries the same ribbon CourseRegistration
      shows; see that file for the reasoning about color alone.
    -->
    <template #ribbon>
      <EnvRibbon environment="Staging" label="Staging. Data here is not real" />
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
        search
        search-variant="expandable"
        search-label="Search the course catalog"
        search-placeholder="Search courses and subjects"
        search-hint="Searches this catalog, not wayne.edu. Press Command or Control plus K."
      >
        <template #nav>
          <RouterLink class="wsu-app-bar__item" to="/catalog">Browse</RouterLink>
          <a class="wsu-app-bar__item" href="#">Subjects</a>
          <a class="wsu-app-bar__item" href="#">Requirements</a>
          <RouterLink class="wsu-app-bar__item" to="/">Registration</RouterLink>
        </template>
      </AppBar>
    </template>

    <template #sidebar>
      <!--
        AppBar's own nav is hidden below the medium breakpoint, and the
        drawer is the only place left to reach it there, so the same links
        are repeated in the `primary-nav` slot. Sidebar hides its own copy
        again once it docks, where AppBar's copy is back.
      -->
      <Sidebar label="Filters">
        <template #primary-nav>
          <li><RouterLink class="wsu-sidebar__link" to="/catalog">Browse</RouterLink></li>
          <li><a class="wsu-sidebar__link" href="#">Subjects</a></li>
          <li><a class="wsu-sidebar__link" href="#">Requirements</a></li>
          <li><RouterLink class="wsu-sidebar__link" to="/">Registration</RouterLink></li>
        </template>

        <SidebarNav
          v-for="group in filters"
          :key="group.heading"
          :heading="group.heading"
          :items="group.items"
        />
      </Sidebar>
    </template>

    <template #footer>
      <OfficialFooter />
    </template>

    <Breadcrumbs :items="crumbs" />

    <PageHeader title="Computer Science" subtitle="Winter 2027 · 34 courses">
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

    <!-- Announced as it changes, so a screen reader user knows a search
         returned something without hunting for it. -->
    <p class="wsu-field__hint count" role="status">Showing 4 of 34 courses</p>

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

    <DataTable
      :columns="columns"
      :rows="courses"
      caption="Computer Science courses, Winter 2027"
    >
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

    <!-- Mockup frames: the same subscription, shown the way each surface
         actually presents it rather than described in prose. -->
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
      <div style="inline-size:100%;box-sizing:border-box;padding:var(--wsu-space-6) var(--wsu-space-4)">
        <p style="margin:0 0 var(--wsu-space-3);font-weight:var(--wsu-font-weight-bold)">Before the exam</p>
        <div style="display:grid;gap:var(--wsu-space-1);margin-block-end:var(--wsu-space-3)">
          <Checkbox name="task-1" label="Review lecture notes" :model-value="true" />
          <Checkbox name="task-2" label="Print the formula sheet" />
          <Checkbox name="task-3" label="Confirm the room number" />
        </div>
        <Input name="new-task" label="New task" placeholder="Add a task" />
        <Button variant="primary" size="sm" style="margin-block-start:var(--wsu-space-2)">Add task</Button>
      </div>
    </Window>
    <Browser class="section" url="catalog.wayne.edu/sections/csc-2110-001">
      <div style="inline-size:100%;box-sizing:border-box;padding:var(--wsu-space-6) var(--wsu-space-4)">
        <p style="margin:0 0 var(--wsu-space-3);font-weight:var(--wsu-font-weight-bold);font-size:var(--wsu-font-size-lg)">Winter 2027 registration</p>
        <p class="wsu-prose" style="margin:0 0 var(--wsu-space-3)">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
        <p class="wsu-prose">Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>
      </div>
    </Browser>
    <Phone class="section">
      <p class="wsu-prose" style="padding:var(--wsu-space-4)">CSC 2110 meets next on Wednesday at 10:30.</p>
    </Phone>

    <h2 class="section">Frequently asked questions</h2>
    <Accordion class="section" :items="faqItems">
      <template #account><p class="wsu-prose">No. Anyone can search and browse. Signing in is only required to register for a section.</p></template>
      <template #seats><p class="wsu-prose">They update from the registration system every few minutes, so a seat shown as open can fill before you submit.</p></template>
    </Accordion>

    <!--
      No `href`, so the pager renders <button>s and emits `change`. This is a
      client-side list, and an <a> without an href is not focusable and has no
      link role (2.1.1, 4.1.2).
    -->
    <Pagination
      class="pager"
      :current="page"
      :total="3"
      label="Catalog pages"
      @change="page = $event"
    />
  </AppShell>
</template>

<style scoped>
/**
 * Page layout only, the same distinction as CourseRegistration.vue: neither
 * selector below reaches a `wsu-` class, so nothing here restyles a WayneUI
 * component. Just the margins around this page's own count and pager.
 */
.highlights {
  margin-block-end: var(--wsu-space-6);
}

.count {
  margin-block-end: var(--wsu-space-4);
}

.catalog-tabs {
  margin-block-end: var(--wsu-space-6);
  max-inline-size: 34rem;
}

.catalog-divider {
  margin-block: var(--wsu-space-6);
}

.section {
  margin-block-end: var(--wsu-space-6);
}

.pager {
  margin-block-start: var(--wsu-space-6);
}
</style>
