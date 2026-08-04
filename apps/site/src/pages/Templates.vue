<script setup>
/**
 * The template gallery.
 *
 * Both templates, running, at real size, in a frame that loads the real
 * stylesheet from /v2/. The files in those frames are the files in
 * apps/examples/static-html, copied by scripts/copy-assets.mjs with one edit:
 * the asset prefix. They are the markup contract, so showing anything other
 * than the actual file would defeat the point of having one.
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  Icon,
  PageHeader,
  Sidebar,
  SidebarNav,
} from '@waynestate/wayne-ui-vue'

import SiteShell from '../components/SiteShell.vue'
import PrimaryNav from '../components/PrimaryNav.vue'
import { DOCS, navFor } from '../lib/site.mjs'
import gallery from '../generated/gallery-summary.json'

const nav = navFor('/templates/')

const TEMPLATES = [
  {
    id: 'internal',
    title: 'Internal application',
    file: '/examples/index.html',
    source: 'apps/examples/static-html/index.html',
    lede: 'A compact bar, the shield, and full width. This is the default for anything behind a login.',
    facts: [
      ['Chrome', 'wsu-app-bar--compact, shield only'],
      ['Width', 'Full bleed'],
      ['Stylesheet', 'wayne-ui.css'],
      ['Search', 'Inline in the bar, collapsing to a row below 768px'],
      ['Footer', 'Warrior Strong, drawn as a CSS mask so it takes the theme colour'],
    ],
    notes: [
      'The bar went from about 140 pixels of chrome to 89 by dropping a marketing masthead an internal tool has no use for. The shield establishes Wayne State, the application name establishes the tool, and the rest of the bar belongs to the tool.',
      'The environment ribbon is text, not a maroon navigation bar. 1.x signalled staging by recolouring the whole bar, which is information by colour alone.',
    ],
  },
  {
    id: 'public',
    title: 'Publicly accessible application',
    file: '/examples/public-app.html',
    source: 'apps/examples/static-html/public-app.html',
    lede: 'The real wayne.edu masthead and footer above the application’s own bar, constrained to 1200 pixels.',
    facts: [
      ['Chrome', '@waynestate/wsuheader and @waynestate/wsufooter'],
      ['Width', '1200px'],
      ['Stylesheet', 'wayne-ui-official.css'],
      ['Search', 'Expanding, because the masthead already carries a wayne.edu field'],
      ['Footer', 'The official university footer'],
    ],
    notes: [
      'The masthead and the footer are npm dependencies, rendered unmodified. They are the components wayne.edu itself renders and they are not ours to fork. 1.x carried a 2017 paste of the masthead that still contained an Internet Explorer 9 filter, and was never re-synced.',
      'The application still has its own search, because searching the app’s records is a requirement either way. The wayne.edu field in the masthead is a different control doing a different job, so this one rests as an icon and grows when reached for. The growth is what says the icon and the field are one control.',
    ],
  },
]

/**
 * This page's own table of contents.
 *
 * Built from `TEMPLATES` rather than typed a second time, so a template
 * cannot be renamed in one list and not the other.
 */
const sections = [
  {
    heading: 'On this page',
    items: [
      ...TEMPLATES.map((template) => ({ label: template.title, href: `#${template.id}` })),
      { label: 'These two files are the contract', href: '#frames' },
    ],
  },
]

/**
 * The frames follow the site's theme.
 *
 * They are real documents loading the real theme module and the same origin,
 * so they already see whatever this page sees in `localStorage`: an explicit
 * choice if the reader made one with the toggle in the bar, and the operating
 * system's preference otherwise. Changing `theme.value` changes the frame's
 * `:key`, which reloads it, and the reload is the demonstration: the frame
 * resolves its theme the same way any real page load does.
 *
 * What this does not do is write `wsu-theme` itself. This page did not ask
 * anyone which theme they want; only the toggle does that. Writing a stored
 * value here would tell the runtime a choice was made that nobody made, and
 * every page after this one, on every future visit, would stop following the
 * operating system and start following whatever this page happened to be
 * showing when it last mounted.
 */
const theme = ref('wsu')
let observer = null

const sync = () => {
  theme.value = document.documentElement.getAttribute('data-theme') ?? 'wsu'
}

onMounted(() => {
  sync()
  observer = new MutationObserver(sync)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
})

onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <SiteShell current="/templates/">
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

    <Breadcrumbs :items="[{ label: 'WayneUI', href: '/' }, { label: 'Templates' }]" />

    <PageHeader
      title="Templates"
      subtitle="Both of them are application templates. The difference is who can reach the page."
    />

    <div class="site-callout" style="margin-block-end: var(--wsu-space-10)">
      <p>
        These frames load the two files in
        <code class="site-inline-code">apps/examples/static-html</code>, served as they are, with
        the same <code class="site-inline-code">wayne-ui.css</code> a consumer downloads. They are
        the source of truth for what WayneUI markup looks like:
        <code class="site-inline-code">scripts/extract-contract.mjs</code> reads them into
        <code class="site-inline-code">contract/markup-contract.json</code>, and the Vue package,
        the Blade components and the framework-free PHP helpers are all tested against that file.
        A component never wins an argument with a template.
      </p>
    </div>

    <section v-for="template in TEMPLATES" :id="template.id" :key="template.id" class="site-section">
      <div class="site-entry__head">
        <h2 style="margin: 0">{{ template.title }}</h2>
        <Badge variant="brand">markup contract</Badge>
      </div>
      <p class="site-section__lede">{{ template.lede }}</p>

      <div class="site-template">
        <iframe
          :key="`${template.id}-${theme}`"
          class="site-template__frame"
          :src="template.file"
          :title="`${template.title}, running at full size`"
          loading="lazy"
        />

        <div class="site-row">
          <Button variant="primary" as="a" :href="template.file" target="_blank" rel="noopener">
            Open full screen
            <Icon name="external-link" />
          </Button>
          <Button variant="outline" as="a" :href="`${DOCS}/guide/static-html`">
            How to build this
          </Button>
        </div>

        <div class="site-grid site-grid--wide">
          <Card title="What it is" :title-level="3">
            <dl class="site-dl">
              <template v-for="[term, value] in template.facts" :key="term">
                <dt>{{ term }}</dt>
                <dd>{{ value }}</dd>
              </template>
              <dt>Source</dt>
              <dd>
                <code class="site-inline-code">{{ template.source }}</code>
              </dd>
            </dl>
          </Card>

          <Card title="Why it is that way" :title-level="3">
            <ul class="site-notes" style="margin-block-start: 0">
              <li v-for="note in template.notes" :key="note">{{ note }}</li>
            </ul>
          </Card>
        </div>
      </div>
    </section>

    <section class="site-section" aria-labelledby="frames">
      <h2 id="frames">These two files are the contract</h2>
      <p class="site-section__lede">
        These are not pictures of the templates. They are the templates. Both files are read by
        the build, which records every class, ARIA attribute and data-wsu-* hook they contain, and
        Blade, Inertia, Vue and framework-free PHP are each tested against that record rather than
        against anyone's memory of it. So a page you build on any of the four paths emits what you
        are looking at here, and a drawer behaves the same way in all of them because there is one
        implementation rather than four that resemble each other. Choosing between these two
        templates is choosing chrome, not choosing a codebase.
      </p>
      <p>
        <Button variant="outline" as="a" href="/components/">
          {{ gallery.counts.components }} components, rendered inline
          <Icon name="chevron-right" />
        </Button>
      </p>
    </section>
  </SiteShell>
</template>
