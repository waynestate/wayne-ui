<script setup>
/**
 * A starting page inside the WSU chrome.
 *
 * Here so that `npx shadcn-vue add .../wsu-app-shell.json` produces something
 * you can actually look at in a browser, rather than a layout with a hole in
 * the middle. Delete it once your own page exists; nothing else imports it.
 *
 * The markup below is the only place in this registry that writes WayneUI
 * class names by hand, and it writes exactly three: `wsu-stack` and `wsu-prose`
 * from the base layer, which are layout aids a page applies to its own content,
 * and nothing else. Everything with behaviour or state (the stats, the alert,
 * the table, the card) is a component from @waynestate/wayne-ui-vue, so
 * this page cannot drift from the markup contract that keeps the Vue, Blade,
 * raw-PHP and static-HTML paths identical.
 */
import {
  Alert,
  Badge,
  Button,
  Card,
  DataTable,
  Icon,
  Kbd,
  Stat,
  StatusDot,
} from '@waynestate/wayne-ui-vue'
import WsuAppShell from '@/components/wsu/WsuAppShell.vue'
import WsuBreadcrumbs from '@/components/wsu/WsuBreadcrumbs.vue'
import WsuPageHeader from '@/components/wsu/WsuPageHeader.vue'

const nav = [
  { label: 'Term', href: '#', current: true },
  { label: 'Catalog', href: '#' },
  { label: 'Advising', href: '#' },
]

const groups = [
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
  { label: 'Select courses', href: '#' },
]

const columns = [
  { key: 'course', label: 'Course', sortable: true },
  { key: 'title', label: 'Title' },
  { key: 'credits', label: 'Credits' },
  { key: 'seats', label: 'Seats' },
  { key: 'status', label: 'Status' },
]

const rows = [
  { course: 'CSC 2110', title: 'Computer Science I', credits: 4, seats: '12 of 40', status: 'Open' },
  { course: 'MAT 2010', title: 'Calculus I', credits: 4, seats: '0 of 35', status: 'Closed' },
  { course: 'ENG 3050', title: 'Technical Communication', credits: 3, seats: '4 of 25', status: 'Waitlist' },
]

/** Status is a word first and a colour second, never colour alone (1.4.1). */
const badge = { Open: 'success', Closed: 'danger', Waitlist: 'accent' }
</script>

<template>
  <WsuAppShell title="Course Registration" :nav="nav" :groups="groups" user="ee6515">
    <WsuBreadcrumbs :items="crumbs" />

    <WsuPageHeader title="Select courses" subtitle="Winter 2027 · registration closes 8 November">
      <template #actions>
        <Button variant="outline"><Icon name="download" />Export</Button>
        <Button variant="primary"><Icon name="plus" />Add course</Button>
      </template>
    </WsuPageHeader>

    <StatusDot variant="success">Registration open</StatusDot>

    <div class="wsu-stack">
      <Stat label="Credits enrolled" :value="12" />
      <Stat label="Credits required" :value="15" />
      <Stat label="Holds" :value="1" />
    </div>

    <Alert variant="warning" title="Advising hold">
      You must meet with an advisor before registering for more than 12 credits.
    </Alert>

    <DataTable :columns="columns" :rows="rows" caption="Available courses, Winter 2027">
      <template #cell-status="{ value }">
        <Badge :variant="badge[value]">{{ value }}</Badge>
      </template>
    </DataTable>

    <Card title="Next steps">
      <p class="wsu-prose">
        Replace this page with your own. The chrome around it stays: the bar,
        the sidebar, the drawer, the theme toggle and the skip link. Press
        <Kbd>Esc</Kbd> to close an open drawer or dialog.
      </p>
    </Card>
  </WsuAppShell>
</template>
