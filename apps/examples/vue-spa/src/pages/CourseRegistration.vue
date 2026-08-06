<script setup>
/**
 * The internal application template.
 *
 * The Vue rendering of apps/examples/static-html/index.html, component for
 * component. It is worth reading the two side by side: they emit the same class
 * names, the same ARIA and the same data attributes, which is the only reason
 * the four consumer paths render identically rather than merely similarly.
 * contract/markup-contract.json is what holds them to it.
 *
 * One bar, not three. A public site stacks the university masthead above the
 * site's own navigation. See CourseCatalog.vue, which uses the real
 * @waynestate header. An internal tool is not a marketing surface: stacking a
 * full masthead, a wayne.edu search box and an application bar spends around
 * 140px and a good deal of attention before the user reaches what they came
 * for. So the shield establishes Wayne State, the application name establishes
 * the tool, and the rest of the bar belongs to the tool.
 */
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import {
  Accordion,
  Alert,
  AppBar,
  AppShell,
  Avatar,
  Badge,
  Breadcrumbs,
  Browser,
  Button,
  Card,
  Chat,
  CodeBlock,
  Checkbox,
  Countdown,
  DataTable,
  Divider,
  EmptyState,
  EnvRibbon,
  Footer,
  Icon,
  Input,
  Kbd,
  Loading,
  PageHeader,
  Phone,
  Progress,
  RadioGroup,
  Select,
  Sidebar,
  SidebarNav,
  SkipLink,
  Stat,
  StatusDot,
  Tabs,
  Terminal,
  Textarea,
  TextRotate,
  Timeline,
  Window,
} from '@waynestate/wayne-ui-vue'

const query = ref('')

const courseTab = ref('schedule')
const courseTabs = [
  { id: 'schedule', label: 'Schedule' },
  { id: 'prerequisites', label: 'Prerequisites' },
  { id: 'seats', label: 'Seats' },
]

const sidebar = [
  {
    heading: 'Registration',
    items: [
      { label: 'Select courses', href: '#', icon: 'clipboard-list', current: true },
      { label: 'My schedule', href: '#', icon: 'calendar' },
      { label: 'Course catalog', href: '#', icon: 'book-open' },
    ],
  },
  {
    heading: 'Records',
    items: [
      { label: 'Degree progress', href: '#', icon: 'graduation-cap' },
      { label: 'Transcripts', href: '#', icon: 'file-text' },
    ],
  },
]

const crumbs = [
  { label: 'Home', href: '#' },
  { label: 'Registration', href: '#' },
  { label: 'Select courses' },
]

const stats = [
  { label: 'Credits enrolled', value: 12 },
  { label: 'Credits required', value: 15 },
  { label: 'Holds', value: 1 },
  { label: 'Waitlisted', value: 2 },
]

const registrationTimeline = [
  { time: 'Oct 13', datetime: '2026-10-13', title: 'Priority registration opened' },
  { time: 'Jan 11', datetime: '2027-01-11', title: 'Winter term begins' },
  { time: 'Jan 25', datetime: '2027-01-25', title: 'Last day to add or drop without a grade' },
  { time: 'Nov 8', datetime: '2027-11-08', title: 'Registration closes' },
]

const faqItems = [
  { id: 'hold', summary: 'Why do I have an advising hold?', open: true },
  { id: 'closed', summary: 'Can I register for a closed section?' },
]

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

const columns = [
  { key: 'course', label: 'Course', sortable: true },
  { key: 'title', label: 'Title' },
  { key: 'credits', label: 'Credits' },
  { key: 'seats', label: 'Seats' },
  { key: 'status', label: 'Status' },
]

const courses = [
  { course: 'CSC 2110', title: 'Computer Science I', credits: 4, seats: '12 of 40', status: 'Open' },
  { course: 'MAT 2010', title: 'Calculus I', credits: 4, seats: '0 of 35', status: 'Closed' },
  { course: 'ENG 3050', title: 'Technical Communication', credits: 3, seats: '4 of 25', status: 'Waitlist' },
  { course: 'HIS 1300', title: 'The American Experience', credits: 3, seats: '22 of 60', status: 'Open' },
]

/** Status is a word first and a color second, never color alone (1.4.1). */
const badge = { Open: 'success', Closed: 'danger', Waitlist: 'accent' }

const override = ref({ course: 'MAT 2010', reason: '', term: 'Winter 2027', contactMethod: 'email', advisor: false })

/**
 * Server-side validation, as an application would receive it. Left populated so
 * the error treatment is visible: a message with an icon, wired to the field
 * with aria-describedby, never the red border alone (1.4.1, 3.3.1).
 */
const errors = ref({ reason: 'Tell us why you need this override.' })

function submit() {
  errors.value = override.value.reason ? {} : { reason: 'Tell us why you need this override.' }
}
</script>

<template>
  <!-- 2.4.1. First thing in the tab order, visible once focused, and outside
       the shell so nothing precedes it. -->
  <SkipLink />

  <AppShell>
    <!--
      Non-production indicator. 1.x signaled this by turning the whole
      navigation bar maroon. Information by color alone. Here the color is
      kept as the familiar cue but the strip says what it means.
    -->
    <template #ribbon>
      <EnvRibbon environment="Staging" label="Staging. Data here is not real" />
    </template>

    <template #bar>
      <AppBar
        v-model:search-query="query"
        variant="compact"
        title="Course Registration"
        mark="/assets/wayne-ui/marks/wsu-shield.svg"
        search
        search-label="Search courses and students"
        search-placeholder="Search courses, students, sections"
        user="ee6515"
      >
        <!--
          The nav slot rather than the `nav` prop, so the links are RouterLinks
          and stay client-side. RouterLink sets aria-current="page" on the
          active one by itself, which is what the stylesheet keys off, so the
          highlighted item and the announced item are the same fact.
        -->
        <template #nav>
          <RouterLink class="wsu-app-bar__item" to="/">Term</RouterLink>
          <RouterLink class="wsu-app-bar__item" to="/catalog">Catalog</RouterLink>
          <a class="wsu-app-bar__item" href="#">Advising</a>
        </template>
      </AppBar>
    </template>

    <template #sidebar>
      <!--
        AppBar's own nav is hidden below the medium breakpoint, and the
        drawer is the only place left to reach it there, so the same three
        links are repeated in the `primary-nav` slot. Sidebar hides its own
        copy again once it docks, where AppBar's copy is back.
      -->
      <Sidebar label="Sections">
        <template #primary-nav>
          <li><RouterLink class="wsu-sidebar__link" to="/">Term</RouterLink></li>
          <li><RouterLink class="wsu-sidebar__link" to="/catalog">Catalog</RouterLink></li>
          <li><a class="wsu-sidebar__link" href="#">Advising</a></li>
        </template>

        <SidebarNav
          v-for="group in sidebar"
          :key="group.heading"
          :heading="group.heading"
          :items="group.items"
        />
      </Sidebar>
    </template>

    <template #footer>
      <Footer
        mark="/assets/wayne-ui/marks/warrior-strong.svg"
        :links="[
          { label: 'wayne.edu', href: 'https://wayne.edu/' },
          { label: 'Help Desk', href: 'https://tech.wayne.edu/' },
          { label: 'Accessibility', href: 'https://wayne.edu/accessibility/' },
          { label: 'Privacy and University Policies', href: 'https://wayne.edu/policies' },
        ]"
      />
    </template>

    <Breadcrumbs :items="crumbs" />

    <PageHeader
      title="Select courses"
      subtitle="Winter 2027 · registration closes 8 November"
    >
      <template #actions>
        <Button variant="outline"><Icon name="download" />Export</Button>
        <Button variant="primary"><Icon name="plus" />Add course</Button>
      </template>
    </PageHeader>

    <TextRotate
      class="section"
      label="Announcements"
      :items="[
        '2 seats just opened in CSC 2110.',
        'Advising hours are extended through Friday.',
        'Financial aid disbursements begin January 15.',
      ]"
    />

    <div class="stats">
      <Stat v-for="stat in stats" :key="stat.label" :label="stat.label" :value="stat.value" />
    </div>

    <Progress
      :value="stats[0].value"
      :max="stats[1].value"
      :label="`Credits enrolled toward the ${stats[1].value} required`"
      class="stats-progress"
    />

    <div class="wsu-stack section">
      <Alert variant="warning" title="Advising hold">
        You must meet with an advisor before registering for more than 12 credits.
      </Alert>
      <Alert variant="success" title="Tuition assessed">
        Your winter balance is available in Academica.
      </Alert>
    </div>

    <DataTable
      :columns="columns"
      :rows="courses"
      caption="Available courses, Winter 2027"
    >
      <template #cell-status="{ value }">
        <Badge :variant="badge[value]">{{ value }}</Badge>
      </template>
    </DataTable>

    <Tabs class="course-tabs" :tabs="courseTabs" v-model="courseTab" label="Course details">
      <template #schedule><p class="wsu-prose">Monday and Wednesday, 10:30 to 11:45.</p></template>
      <template #prerequisites><p class="wsu-prose">CSC 1100 with a grade of C or better.</p></template>
      <template #seats><p class="wsu-prose">12 of 40 seats remain.</p></template>
    </Tabs>

    <Countdown
      class="section"
      target="2027-11-08T23:59:00-05:00"
      label="Registration closes in"
      subject="Registration"
    />

    <h2 class="section">Registration timeline</h2>
    <Timeline :items="registrationTimeline" />

    <p class="wsu-prose section">Subscribe to these dates in your own calendar app:</p>
    <CodeBlock
      class="section"
      lang="webcal"
      label="calendar subscription link"
      code="webcal://calendar.wayne.edu/registration/ee6515.ics"
    />

    <!-- Mockup frames: the same subscription, shown the way each surface
         actually presents it rather than described in prose. -->
    <h2 class="section">What subscribing looks like</h2>
    <Terminal
      class="section"
      label="Subscribing to the calendar feed"
      :lines="[
        { prompt: '$', text: 'curl -O webcal://calendar.wayne.edu/registration/ee6515.ics' },
        { prompt: '>', text: 'Downloading ee6515.ics...' },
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
    <Browser class="section" url="reg.wayne.edu/schedule/share/9f2a1c">
      <div style="inline-size:100%;box-sizing:border-box;padding:var(--wsu-space-6) var(--wsu-space-4)">
        <p style="margin:0 0 var(--wsu-space-3);font-weight:var(--wsu-font-weight-bold);font-size:var(--wsu-font-size-lg)">Winter 2027 registration</p>
        <p class="wsu-prose" style="margin:0 0 var(--wsu-space-3)">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
        <p class="wsu-prose">Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>
      </div>
    </Browser>
    <Phone class="section">
      <p class="wsu-prose" style="padding:var(--wsu-space-4)">Next class: CSC 2110 at 10:30</p>
    </Phone>

    <!--
      novalidate on purpose, matching the Inertia rendering of this same page.
      The fields still carry `required`, so assistive technology is still told
      which answers are needed; what is turned off is the browser's own
      constraint bubble. Without it, an empty required field blocks the
      `submit` event entirely on the second pass: clear a field that was valid
      a moment ago and press Submit again, and the browser's own validation
      steps in first, `submit` never fires, and this page's own error message
      never has a chance to appear a second time.
    -->
    <form class="card" novalidate @submit.prevent="submit">
      <Card title="Request an override">
        <Input v-model="override.course" label="Course number" name="course" required autocomplete="off" />
        <Textarea v-model="override.reason" label="Reason" name="reason" required :errors="errors" />
        <Select
          v-model="override.term"
          label="Term"
          name="term"
          :options="['Winter 2027', 'Spring/Summer 2027', 'Fall 2027']"
        />

        <RadioGroup
          id="contact-method"
          v-model="override.contactMethod"
          label="How should we follow up?"
          name="contact-method"
          :options="[
            { value: 'email', label: 'Email' },
            { value: 'phone', label: 'Phone call' },
          ]"
        />
        <Checkbox v-model="override.advisor" label="I have spoken with my advisor" />

        <template #footer>
          <Button variant="primary" type="submit">Submit request</Button>
          <Button variant="ghost">Cancel</Button>
        </template>
      </Card>
    </form>

    <h2 class="section">Controls</h2>
    <div class="controls">
      <Button variant="primary">Primary</Button>
      <Button variant="accent">Accent</Button>
      <Button variant="outline">Outline</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="danger">Danger</Button>
      <Button variant="primary" disabled>Disabled</Button>
      <Badge variant="neutral">Neutral</Badge>
      <Badge variant="brand">Brand</Badge>
      <Badge variant="accent">Accent</Badge>
      <span>Press <Kbd>Esc</Kbd> to close an open drawer or dialog</span>
      <StatusDot variant="success">Registration open</StatusDot>
      <Loading label="Saving changes…" />
      <Avatar name="Jane Rivera" size="sm" />
    </div>

    <p class="wsu-prose section">
      Everything on this page is the same markup the static example emits, with
      the same classes, ARIA and data attributes, rendered by Vue components
      instead of written by hand. Try tabbing through it, or narrowing the
      window to 320&nbsp;pixels.
    </p>

    <h2 class="section">Frequently asked questions</h2>
    <Accordion class="section" :items="faqItems">
      <template #hold><p class="wsu-prose">A hold is placed automatically once you register for more than 12 credits, so an advisor can confirm the load before it is billed.</p></template>
      <template #closed><p class="wsu-prose">Only with an override from the department offering it. Use the form above to request one.</p></template>
    </Accordion>

    <h2 class="section">Ask your advisor</h2>
    <Chat class="section" :items="advisingChat" label="Conversation with your advisor" />

    <Divider class="section">Saved plans</Divider>

    <EmptyState icon="book-open" message="No saved course plans yet.">
      <template #action>
        <Button variant="outline" size="sm">Create a plan</Button>
      </template>
    </EmptyState>
  </AppShell>
</template>

<style scoped>
/**
 * Page layout only.
 *
 * None of the selectors below reach a `wsu-` class. Component styling comes
 * from @waynestate/wayne-ui-css, and a selector here that touched a WayneUI
 * class would be a page quietly forking the design system. What is left is the
 * arrangement of this page's own blocks, written against the tokens so it
 * moves with the rest of the system. The Blade and Inertia renderings of this
 * same page solve it the same way, one with a `<style>` tag, this one with
 * `<style scoped>`.
 */
.stats {
  display: grid;
  gap: var(--wsu-space-4);
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  margin-block-end: var(--wsu-space-6);
}

.stats-progress {
  margin-block-end: var(--wsu-space-6);
}

.section {
  margin-block-start: var(--wsu-space-8);
}

.card {
  display: block;
  margin-block-start: var(--wsu-space-8);
  max-inline-size: 34rem;
}

.course-tabs {
  margin-block-start: var(--wsu-space-8);
  max-inline-size: 34rem;
}

.controls {
  display: flex;
  flex-wrap: wrap;
  gap: var(--wsu-space-2);
  align-items: center;
  margin-block-start: var(--wsu-space-4);
}
</style>
