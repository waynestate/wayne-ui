<script setup>
/**
 * The component gallery.
 *
 * Everything on this page comes out of src/generated/gallery.json, which the
 * build produced by rendering the real packages. Nothing about a component is
 * described here; it is shown, and then the markup it produced is shown next
 * to it.
 */
import { computed, onMounted, ref } from 'vue'
import {
  Badge,
  Breadcrumbs,
  Button,
  EmptyState,
  Icon,
  Input,
  PageHeader,
  Sidebar,
  SidebarNav,
} from '@waynestate/wayne-ui-vue'

import SiteShell from '../components/SiteShell.vue'
import CodeTabs from '../components/CodeTabs.vue'
import LivePreview from '../components/LivePreview.vue'
import PrimaryNav from '../components/PrimaryNav.vue'
import { DOCS, navFor } from '../lib/site.mjs'
import gallery from '../generated/gallery.json'

const nav = navFor('/components/')

const query = ref('')

const groups = computed(() => {
  const needle = query.value.trim().toLowerCase()
  return gallery.groups
    .map((group) => ({
      ...group,
      items: gallery.entries.filter(
        (entry) =>
          entry.group === group.id &&
          (!needle ||
            entry.name.toLowerCase().includes(needle) ||
            entry.slug.includes(needle) ||
            entry.summary.toLowerCase().includes(needle) ||
            entry.classes.some((name) => name.includes(needle))),
      ),
    }))
    .filter((group) => group.items.length)
})

const matches = computed(() => groups.value.reduce((total, g) => total + g.items.length, 0))

/**
 * The sidebar is a table of contents, so it lists what is on screen.
 * Filtering the page and leaving the sidebar full would be two answers to the
 * same question.
 */
const sidebarGroups = computed(() =>
  groups.value.map((group) => ({
    heading: group.title,
    items: group.items.map((entry) => ({
      label: entry.name,
      href: `#${entry.slug}`,
      current: entry.slug === active.value,
    })),
  })),
)

const active = ref('')

/**
 * Mark the entry the reader is looking at.
 *
 * rootMargin pulls the observation line down below the sticky bar, so the
 * highlighted item is the one under the bar rather than the one behind it.
 */
onMounted(() => {
  const observer = new IntersectionObserver(
    (records) => {
      const visible = records.filter((r) => r.isIntersecting)
      if (visible.length) active.value = visible[0].target.id
    },
    { rootMargin: '-25% 0px -65% 0px' },
  )
  for (const node of document.querySelectorAll('.site-entry')) observer.observe(node)
})
</script>

<template>
  <SiteShell current="/components/">
    <template #sidebar>
      <Sidebar label="Components">
        <template #primary-nav>
          <PrimaryNav :items="nav" />
        </template>
        <SidebarNav
          v-for="group in sidebarGroups"
          :key="group.heading"
          :heading="group.heading"
          :items="group.items"
        />
      </Sidebar>
    </template>

    <Breadcrumbs :items="[{ label: 'WayneUI', href: '/' }, { label: 'Components' }]" />

    <PageHeader
      title="Components"
      :subtitle="`${gallery.counts.components} components, each one rendered live and shown as HTML, Blade and Vue`"
    >
      <template #actions>
        <Button variant="outline" as="a" :href="`${DOCS}/components/`">
          Full API reference
          <Icon name="external-link" />
        </Button>
      </template>
    </PageHeader>

    <div class="site-callout" style="margin-block-end: var(--wsu-space-8)">
      <p>
        The HTML tab is not written down anywhere. The build compiles the Vue tab against
        <code class="site-inline-code">@waynestate/wayne-ui-vue</code> and server-renders it, and
        the browser mounts the same string, so the component above and the two tabs below it are
        one thing seen three ways. The Blade tab is rendered by a real Blade compiler, and the
        build fails if the classes it emits differ from the classes the Vue render emits.
      </p>
      <p>
        {{ gallery.counts.withBlade }} of {{ gallery.counts.components }} components render on
        both paths; {{ gallery.counts.classCompared }} are compared class for class. The rest
        take different inputs on each path and say so under their tabs.
        <template v-if="gallery.counts.divergent">
          {{ gallery.counts.divergent }} genuinely disagree, and those are flagged in place
          rather than quietly exempted.
        </template>
      </p>
    </div>

    <div class="site-filter">
      <Input
        id="component-filter"
        v-model="query"
        name="q"
        type="search"
        label="Filter components"
        placeholder="button, wsu-alert, focus"
        hint="Matches the name, the summary and the class names."
      />
      <p class="wsu-sr-only" role="status">
        {{ matches }} of {{ gallery.counts.components }} components shown.
      </p>
    </div>

    <template v-for="group in groups" :key="group.id">
      <h2 :id="group.id" style="margin-block: var(--wsu-space-12) var(--wsu-space-2)">
        {{ group.title }}
      </h2>
      <p class="site-section__lede">{{ group.lede }}</p>

      <article v-for="entry in group.items" :id="entry.slug" :key="entry.slug" class="site-entry">
        <div class="site-entry__head">
          <h3 class="site-entry__title">{{ entry.name }}</h3>
          <Badge v-if="entry.contract" variant="neutral">{{ entry.contract }}</Badge>
          <Badge v-if="entry.inContract" variant="brand">in the markup contract</Badge>
          <Badge v-if="entry.divergence" variant="accent">paths differ</Badge>
          <Badge v-if="!entry.source.blade" variant="neutral">Vue only</Badge>
        </div>

        <p class="site-entry__summary">{{ entry.summary }}</p>

        <LivePreview :entry="entry" />

        <div style="margin-block-start: var(--wsu-space-5)">
          <CodeTabs
            :highlighted="entry.highlighted"
            :source="entry.source"
            :blade-note="entry.bladeNote ?? ''"
            :label="`${entry.name} markup`"
          />
        </div>

        <!--
          A path disagreement is not an aside. It is the most useful thing this
          page found, so it is stated at full width with what differs and how
          the build noticed.
        -->
        <div v-if="entry.divergence" class="site-callout" style="margin-block-start: var(--wsu-space-4)">
          <p><strong>The Blade and Vue paths render this differently.</strong></p>
          <p>{{ entry.divergence }}</p>
        </div>

        <ul v-if="entry.a11y.length" class="site-notes">
          <li v-for="note in entry.a11y" :key="note">{{ note }}</li>
        </ul>

        <div v-if="entry.dataAttributes.length" class="site-meta">
          <Badge v-for="name in entry.dataAttributes" :key="name" variant="neutral">
            {{ name }}
          </Badge>
        </div>
      </article>
    </template>

    <div v-if="!groups.length" class="site-empty-filter">
      <EmptyState icon="search" :message="`Nothing matches “${query}”.`">
        <template #action>
          <Button variant="outline" @click="query = ''">Clear the filter</Button>
        </template>
      </EmptyState>
    </div>

    <!--
      The list is conditional because the answer is currently "none", and an
      empty <ul> is not a way of saying that. It is announced as a list of zero
      items to a screen reader and it is nothing at all on screen, which is how
      it survived here from 2.0.5, when the last unstyled hook was removed,
      until an outside reviewer found it in the DOM. The section stays: the
      count being zero is the finding, and it is only worth reading if the page
      also says what was counted.
    -->
    <section class="site-section" aria-labelledby="hooks">
      <h2 id="hooks">Classes the components emit that the stylesheet does not define</h2>
      <p class="site-section__lede">
        Found by the same check that validates every sample on this page. A class you can write
        in your own stylesheet and get no design system behavior underneath is worth knowing
        about, and "a hook we chose not to style" and "a rule somebody deleted" look identical
        from the markup, so the build refuses to run on one that is not justified by name.
      </p>
      <ul v-if="gallery.unstyledHooks.length" class="site-notes">
        <li v-for="hook in gallery.unstyledHooks" :key="hook.name">
          <code class="site-inline-code">.{{ hook.name }}</code>
          {{ hook.why }}
        </li>
      </ul>
      <p v-else>
        There are none. Every <code class="site-inline-code">wsu-</code> class the
        {{ gallery.counts.components }} samples above emit is one that wayne-ui.css or the
        markup contract defines, and a sample emitting anything else stops the build.
      </p>
    </section>
  </SiteShell>
</template>
