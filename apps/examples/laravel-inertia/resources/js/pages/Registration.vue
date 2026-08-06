<script setup>
/**
 * The internal application template.
 *
 * Every piece of chrome on this page is a server fact arriving as an Inertia
 * prop. `wayneUi` is what WSU\WayneUi\Http\Middleware\HandleWayneUi shares:
 *
 *   wayneUi.app          name, title, heading, subheading, home, template
 *   wayneUi.user         the signed-in person, reduced to one label
 *   wayneUi.breadcrumbs  the trail the controller pushed
 *   wayneUi.nav          primary and sidebar, with `current` already resolved
 *   wayneUi.environment  name, production, ribbon, label
 *
 * That is the whole reason the middleware exists. The Blade components read
 * those five things straight out of the container; a Vue component cannot, and
 * without one shared implementation every Inertia application would reimplement
 * the same props and each would get the shape subtly wrong.
 *
 * One bar, not three. A public site stacks the university masthead above the
 * site's own navigation. See Catalog.vue, which uses the real @waynestate
 * header. An internal tool is not a marketing surface: a full masthead, a
 * wayne.edu search box and an application bar spend around 140px and a good deal
 * of attention before the user reaches what they came for.
 */
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { Link, useForm } from '@inertiajs/vue3'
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
  Dialog,
  Divider,
  EmptyState,
  EnvRibbon,
  ErrorSummary,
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
  Skeleton,
  SkipLink,
  Stat,
  StatusDot,
  Tabs,
  Terminal,
  Textarea,
  TextRotate,
  Timeline,
  Toast,
  Toasts,
  Window,
  provideFormErrors,
  pushToast,
} from '@waynestate/wayne-ui-vue'

import { toCrumbs, toGroups, toLinks } from '../chrome.js'

const props = defineProps({
  /** Shared by HandleWayneUi. */
  wayneUi: { type: Object, required: true },
  /** Shared by Inertia's own middleware: the flashed validation bag. */
  errors: { type: Object, default: () => ({}) },
  flash: { type: Object, default: () => ({}) },
  /** This page's own data, from CourseRegistrationController::index(). */
  summary: { type: Array, default: () => [] },
  courses: { type: Array, default: () => [] },
  terms: { type: Array, default: () => [] },
})

const crumbs = computed(() => toCrumbs(props.wayneUi.breadcrumbs))
const primary = computed(() => toLinks(props.wayneUi.nav?.primary))
const sections = computed(() => toGroups(props.wayneUi.nav?.sidebar))

const query = ref('')

const courseTab = ref('schedule')
const courseTabs = [
  { id: 'schedule', label: 'Schedule' },
  { id: 'prerequisites', label: 'Prerequisites' },
  { id: 'seats', label: 'Seats' },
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

/** Status is a word first and a color second, never color alone (WCAG 1.4.1). */
const badge = { Open: 'success', Closed: 'danger', Waitlist: 'accent' }

const form = useForm({
  course: 'MAT 2010',
  reason: '',
  term: 'winter-2027',
  contactMethod: 'email',
  advisor: false,
})

const dropping = ref(false)

function confirmDrop() {
  dropping.value = false
  pushToast({ variant: 'success', title: 'Dropped', message: 'CSC 2110 was dropped from your schedule.' })
}

/**
 * Publish the server's error bag to every field below.
 *
 * The bag read here is the shared `errors` prop, not the form's local copy, so
 * the messages are the ones Laravel flashed. That works for an Inertia visit and
 * for a plain full-page POST alike, and it means no field is passed an `error`,
 * an id, an aria-describedby or an aria-invalid. Each one looks itself up by
 * name and wires itself.
 */
provideFormErrors(() => props.errors)

function submit() {
  // Not `:disabled="form.processing"` on the button below: a disabled control
  // is dropped from the tab order the instant the attribute lands, so the
  // very button the user's focus is sitting on when they press it would blur
  // straight to <body>. Guarding here instead keeps a genuine double click
  // from racing itself without ever taking focus away from anyone.
  if (form.processing) return
  form.post('/override', { preserveScroll: true })
}

/**
 * Focus (and so scroll to) the confirmation once it exists.
 *
 * `preserveScroll` on the post above is deliberate: saving a request should
 * not throw the user back to the top of a page they were already partway
 * down. Left alone, that is also the whole problem, because the confirmation
 * can render above the preserved scroll position, off screen, with focus
 * still on whatever was clicked. `role="status"` on Alert is not enough by
 * itself either: a live region has to already exist in the page before its
 * content changes for most assistive technology to pick up the change
 * reliably, and this one is created fresh by the same render that adds the
 * message. Focusing it, the same technique ErrorSummary uses for a failure,
 * both moves focus to the answer and scrolls it into view.
 */
async function focusStatus() {
  if (!props.flash.status) return
  await nextTick()
  document.getElementById('submission-status')?.focus({ preventScroll: false })
}

onMounted(focusStatus)
watch(() => props.flash.status, focusStatus)
</script>

<template>
  <!-- 2.4.1. First thing in the tab order, visible once focused, and outside the
       shell so nothing precedes it. -->
  <SkipLink />

  <AppShell>
    <!--
      Non-production indicator. The server decides whether it shows; 1.x
      signaled the same thing by turning the whole navigation bar maroon, which
      is information by color alone. Here the color is kept as the familiar cue
      and the strip says what it means in words.
    -->
    <template #ribbon>
      <EnvRibbon
        v-if="wayneUi.environment.ribbon"
        :environment="wayneUi.environment.name"
        :label="wayneUi.environment.label"
      />
    </template>

    <template #bar>
      <AppBar
        v-model:search-query="query"
        variant="compact"
        :title="wayneUi.app.name"
        :title-href="wayneUi.app.home"
        mark="/vendor/wayne-ui/marks/wsu-shield.svg"
        search
        search-label="Search courses and students"
        search-placeholder="Search courses, students, sections"
        :user="wayneUi.user?.label ?? ''"
      >
        <!--
          The nav slot rather than the `nav` prop, so the links are Inertia
          <Link>s and stay client-side. `current` is still the server's answer:
          aria-current is what the stylesheet keys off, so the highlighted item
          and the announced item are one fact.
        -->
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
      <Sidebar label="Sections">
        <template #primary-nav>
          <li v-for="item in primary" :key="item.href + item.label">
            <Link class="wsu-sidebar__link" :href="item.href" :aria-current="item.current ? 'page' : undefined">
              {{ item.label }}
            </Link>
          </li>
        </template>

        <SidebarNav
          v-for="group in sections"
          :key="group.heading"
          :heading="group.heading"
          :items="group.items"
          :link-as="Link"
        />
      </Sidebar>
    </template>

    <template #footer>
      <Footer
        :links="[
          { label: 'wayne.edu', href: 'https://wayne.edu/' },
          { label: 'Help Desk', href: 'https://tech.wayne.edu/' },
          { label: 'Accessibility', href: 'https://wayne.edu/accessibility/' },
          { label: 'Privacy and University Policies', href: 'https://wayne.edu/policies' },
        ]"
      />
    </template>

    <Breadcrumbs :items="crumbs" :link-as="Link" />

    <PageHeader :title="wayneUi.app.heading" :subtitle="wayneUi.app.subheading">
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

    <div class="summary">
      <Stat v-for="figure in summary" :key="figure.label" :label="figure.label" :value="figure.value" />
    </div>

    <Progress
      v-if="summary[0] && summary[1]"
      :value="summary[0].value"
      :max="summary[1].value"
      :label="`Credits enrolled toward the ${summary[1].value} required`"
      class="summary-progress"
    />

    <div class="wsu-stack section">
      <Alert
        v-if="flash.status"
        id="submission-status"
        tabindex="-1"
        variant="success"
        title="Request submitted"
      >
        {{ flash.status }}
      </Alert>
      <Alert variant="warning" title="Advising hold">
        You must meet with an advisor before registering for more than 12 credits.
      </Alert>
      <Alert variant="success" title="Tuition assessed">
        Your winter balance is available in Academica.
      </Alert>
    </div>

    <DataTable :columns="columns" :rows="courses" caption="Available courses, Winter 2027">
      <template #cell-status="{ value }">
        <Badge :variant="badge[value]">{{ value }}</Badge>
      </template>
    </DataTable>

    <Tabs class="override" :tabs="courseTabs" v-model="courseTab" label="Course details">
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
      <div style="inline-size: 100%; box-sizing: border-box; padding: var(--wsu-space-6) var(--wsu-space-4)">
        <p style="margin: 0 0 var(--wsu-space-3); font-weight: var(--wsu-font-weight-bold)">Before the exam</p>
        <div style="display: grid; gap: var(--wsu-space-1); margin-block-end: var(--wsu-space-3)">
          <Checkbox id="rg-task-1" name="task-1" label="Review lecture notes" :model-value="true" />
          <Checkbox id="rg-task-2" name="task-2" label="Print the formula sheet" />
          <Checkbox id="rg-task-3" name="task-3" label="Confirm the room number" />
        </div>
        <Input id="rg-new-task" name="new-task" label="New task" placeholder="Add a task" />
        <Button variant="primary" size="sm" style="margin-block-start: var(--wsu-space-2)">Add task</Button>
      </div>
    </Window>
    <Browser class="section" url="reg.wayne.edu/schedule/share/9f2a1c">
      <div style="inline-size: 100%; box-sizing: border-box; padding: var(--wsu-space-6) var(--wsu-space-4)">
        <p style="margin: 0 0 var(--wsu-space-3); font-weight: var(--wsu-font-weight-bold); font-size: var(--wsu-font-size-lg)">Winter 2027 registration</p>
        <p class="wsu-prose" style="margin: 0 0 var(--wsu-space-3)">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
        <p class="wsu-prose">Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>
      </div>
    </Browser>
    <Phone class="section">
      <p class="wsu-prose" style="padding: var(--wsu-space-4)">Next class: CSC 2110 at 10:30</p>
    </Phone>

    <!--
      A real form against a real route.

      POST /override validates on the server. Nothing below passes an error
      message: provideFormErrors() published the bag once, and each field finds
      its own by name. The summary at the top takes focus, because after a failed
      submit the user is left at the top of the page with no idea which of four
      fields is wrong (WCAG 3.3.1), and every entry links to its field.
    -->
    <!--
      novalidate on purpose. The fields still carry `required`, so assistive
      technology is told which answers are needed. What is turned off is the
      browser's own constraint bubble, which reports one field at a time,
      disappears on blur, is not reliably announced, and cannot be given an error
      summary. The server validates either way, and this is what lets its answer
      be the one the user sees (WCAG 3.3.1, 3.3.3).
    -->
    <div class="override">
      <ErrorSummary :errors="errors" title="There is a problem with this request" />

      <!--
        title-id, and aria-labelledby on the real <form> below, name it: the
        same pattern apps/examples/static-html/index.html documents, the form
        landmark and the card title are the same fact rather than two names
        for the same thing.

        The form itself wraps only the fields, not the footer: Card's own
        footer slot renders as a sibling <div>, outside whatever the default
        slot is wrapped in, so a submit button that needs to reach this form
        from there is associated by `form="override-form"` (HTML5's own
        mechanism for a control outside its form) rather than by nesting.
      -->
      <Card title="Request an override" title-id="override-title">
        <form id="override-form" aria-labelledby="override-title" novalidate @submit.prevent="submit">
          <Input id="course" v-model="form.course" label="Course number" name="course" required autocomplete="off" />

          <Textarea
            id="reason"
            v-model="form.reason"
            label="Reason"
            name="reason"
            required
            hint="The registrar reads this, so say what a seat in the section would let you finish."
          />

          <Select id="term" v-model="form.term" label="Term" name="term" :options="terms" />

          <RadioGroup
            id="contact-method"
            v-model="form.contactMethod"
            label="How should we follow up?"
            name="contact-method"
            :options="[
              { value: 'email', label: 'Email' },
              { value: 'phone', label: 'Phone call' },
            ]"
          />

          <Checkbox id="advisor" v-model="form.advisor" name="advisor" label="I have spoken with my advisor" />
        </form>

        <template #footer>
          <Button variant="primary" type="submit" form="override-form" :loading="form.processing">Submit request</Button>
          <Button variant="ghost">Cancel</Button>
        </template>
      </Card>
    </div>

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
      Every element on this page comes from
      <code>@waynestate/wayne-ui-vue</code>, and every piece of chrome comes
      from the <code>wayneUi</code> prop that
      <code>HandleWayneUi</code> shares. Try tabbing through it, or narrowing the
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

    <EmptyState icon="book-open" message="No saved course plans yet." class="section">
      <template #action>
        <Button variant="outline" size="sm">Create a plan</Button>
      </template>
    </EmptyState>

    <h2 class="section">Notifications, loading and dialogs</h2>

    <!-- The region is a landmark on its own, empty or not. Confirming the
         dialog below pushes a real toast into it through the queue; this one
         is a static illustration, the same swatch-of-examples pattern the
         Controls section above already uses. -->
    <Toasts label="Notifications" />
    <Toast class="section" variant="success" title="Saved" message="Your override request was submitted." />

    <div class="section">
      <Skeleton width="12rem" height="1rem" />
    </div>

    <Button class="section" variant="outline" @click="dropping = true">Drop a course</Button>
    <Dialog v-model:open="dropping" title="Drop this course?">
      <p class="wsu-prose">You will lose your seat in CSC 2110 and may not be able to re-enroll before the deadline.</p>
      <template #footer>
        <Button variant="danger" @click="confirmDrop">Drop course</Button>
        <Button variant="ghost" @click="dropping = false">Cancel</Button>
      </template>
    </Dialog>
  </AppShell>
</template>

<style scoped>
/**
 * Page layout only.
 *
 * Nothing here styles a WayneUI component. Those come from
 * @waynestate/wayne-ui-css, and a page that restyles them has quietly
 * forked the design system. What is left is the arrangement of this page's own
 * blocks, written against the tokens so it moves with the rest of the system.
 */
.summary {
  display: grid;
  gap: var(--wsu-space-4);
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  margin-block-end: var(--wsu-space-6);
}

.summary-progress {
  margin-block-end: var(--wsu-space-6);
}

.section {
  margin-block-start: var(--wsu-space-8);
}

.override {
  display: block;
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
