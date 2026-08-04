<script setup>
/**
 * The accessibility case, made with numbers.
 *
 * The argument this page has to win is not "we care about accessibility". It
 * is that the claim is checkable. So every figure names the file it comes from
 * and the command that reproduces it, and the exceptions get the same
 * treatment as the successes.
 */
import { computed } from 'vue'
import {
  Alert,
  Badge,
  Breadcrumbs,
  Button,
  Card,
  DataTable,
  Icon,
  PageHeader,
  Sidebar,
  SidebarNav,
  Stat,
} from '@waynestate/wayne-ui-vue'

import SiteShell from '../components/SiteShell.vue'
import PrimaryNav from '../components/PrimaryNav.vue'
import { DOCS, navFor } from '../lib/site.mjs'
import { DECISIONS, LIGHTHOUSE, LIMITS, MATRIX, SUITES, UNIT_SUITES } from '../lib/gates.mjs'
import tokens from '../generated/tokens.json'

const nav = navFor('/accessibility/')

const suiteColumns = [
  { key: 'name', label: 'What runs' },
  { key: 'figure', label: 'Count', sortable: true },
  { key: 'command', label: 'Reproduce it' },
]

const browserRows = computed(() =>
  SUITES.map((suite) => ({ id: suite.id, ...suite })),
)

const unitRows = computed(() => UNIT_SUITES.map((suite) => ({ id: suite.id, ...suite })))

const sidebar = [
  {
    heading: 'On this page',
    items: [
      { label: 'The bar', href: '#bar' },
      { label: 'The matrix', href: '#matrix' },
      { label: 'What runs', href: '#suites' },
      { label: 'Colour', href: '#colour' },
      { label: 'Decisions made for you', href: '#decisions' },
      { label: 'Where it stops short', href: '#limits' },
      { label: 'Reporting a defect', href: '#reporting' },
    ],
  },
]
</script>

<template>
  <SiteShell current="/accessibility/">
    <template #sidebar>
      <Sidebar label="Sections">
        <template #primary-nav>
          <PrimaryNav :items="nav" />
        </template>
        <SidebarNav
          v-for="group in sidebar"
          :key="group.heading"
          :heading="group.heading"
          :items="group.items"
        />
      </Sidebar>
    </template>

    <Breadcrumbs :items="[{ label: 'WayneUI', href: '/' }, { label: 'Accessibility' }]" />

    <PageHeader
      title="Accessibility"
      subtitle="What is gated, with the numbers and the commands that produce them"
    >
      <template #actions>
        <Button variant="outline" as="a" :href="`${DOCS}/vpat`">
          Conformance report
          <Icon name="external-link" />
        </Button>
      </template>
    </PageHeader>

    <!-- ======================================================= the bar -->
    <section id="bar">
      <p class="site-lede">
        WayneUI targets WCAG 2.2 Level AA as a floor and AAA wherever the palette and the layout
        allow. That is a build gate, not a statement of intent. Nothing in the accessibility
        stages is <code class="site-inline-code">allow_failure</code>, no job downgrades a
        violation to a warning, and nothing publishes unless all three of them are green.
      </p>

      <div class="site-grid" style="margin-block-start: var(--wsu-space-8)">
        <Stat label="Browser tests in the gate" :value="MATRIX.total" />
        <Stat label="Colour pairings measured" :value="tokens.counts.pairs" />
        <Stat label="Lighthouse accessibility, required" :value="LIGHTHOUSE.required" />
        <Stat label="Jobs allowed to fail" value="0" />
      </div>
    </section>

    <!-- ==================================================== the matrix -->
    <section id="matrix" class="site-section">
      <h2>The matrix</h2>
      <p class="site-section__lede">
        Every check below runs against every page, in both themes, at three widths. The widths
        are not arbitrary.
      </p>

      <div class="site-grid site-grid--wide">
        <Card title="Pages" :title-level="3">
          <p class="site-gate__figure">{{ MATRIX.pages }}</p>
          <p>
            Two per consumer path: static HTML, raw PHP, the Vue single-page application and
            Laravel with Blade. Each path renders both templates, so the internal and the publicly
            accessible one are both measured four ways. The {{ MATRIX.showcasePages }} pages of
            this site are gated the same way, by the showcase suite below.
          </p>
        </Card>

        <Card title="Themes" :title-level="3">
          <p class="site-gate__figure">{{ MATRIX.themes }}</p>
          <p>
            Light and dark, applied through <code class="site-inline-code">localStorage</code>
            before first paint, exactly as a real page does it. Several defects this project has
            shipped internally appeared in one theme only.
          </p>
        </Card>

        <Card title="Widths" :title-level="3">
          <p class="site-gate__figure site-matrix">{{ MATRIX.widths.join(' / ') }}</p>
          <p>
            320 is the reflow width in 1.4.10, which is also 1280 at 400% zoom. 768 is exactly the
            breakpoint where the sidebar becomes a drawer, so both sides of it are covered. 1440 is
            a docked sidebar on an ordinary desktop.
          </p>
        </Card>
      </div>
    </section>

    <!-- ==================================================== the suites -->
    <section id="suites" class="site-section">
      <h2>What actually runs</h2>
      <p class="site-section__lede">
        {{ MATRIX.browserTests }} browser tests plus {{ MATRIX.visualTests }} screenshot
        comparisons. Retries are set to zero, because a gate that passes on the second attempt
        has told you the page is sometimes inaccessible.
      </p>

      <DataTable
        caption="Browser accessibility suites"
        :columns="suiteColumns"
        :rows="browserRows"
        :row-header="false"
      >
        <template #cell-name="{ row }">
          <strong>{{ row.name }}</strong>
          <span class="site-note">{{ row.detail }}</span>
        </template>
        <template #cell-figure="{ row }">
          <span class="site-ratio">{{ row.figure }}</span>
          <span class="site-note">{{ row.unit }}</span>
        </template>
        <template #cell-command="{ row }">
          <code class="site-inline-code">{{ row.command }}</code>
          <span class="site-note">{{ row.file }}</span>
        </template>
      </DataTable>

      <h3 style="margin-block: var(--wsu-space-8) var(--wsu-space-3)">Before the browser starts</h3>

      <DataTable
        caption="Unit suites that gate the same claim"
        :columns="suiteColumns"
        :rows="unitRows"
        :row-header="false"
      >
        <template #cell-name="{ row }">
          <strong>{{ row.name }}</strong>
          <span class="site-note">{{ row.detail }}</span>
        </template>
        <template #cell-figure="{ row }">
          <span class="site-ratio">{{ row.figure }}</span>
          <span class="site-note">{{ row.unit }}</span>
        </template>
        <template #cell-command="{ row }">
          <code class="site-inline-code">{{ row.command }}</code>
          <span class="site-note">{{ row.file }}</span>
        </template>
      </DataTable>

      <div class="site-callout" style="margin-block-start: var(--wsu-space-6)">
        <p>
          <strong>Lighthouse accessibility must score {{ LIGHTHOUSE.required }}.</strong>
          {{ LIGHTHOUSE.detail }} It runs {{ LIGHTHOUSE.audits }} audits, one per page per theme.
        </p>
      </div>
    </section>

    <!-- ===================================================== the colour -->
    <section id="colour" class="site-section">
      <h2>Colour</h2>
      <p class="site-section__lede">
        {{ tokens.counts.pairs }} pairings, {{ tokens.counts.light }} light and
        {{ tokens.counts.dark }} dark. {{ tokens.counts.aaa }} of them are held to 7:1, which is
        the AAA figure in 1.4.6, rather than the 4.5:1 AA floor.
      </p>

      <div class="site-grid">
        <Card title="Body text" :title-level="3">
          <p class="site-gate__figure">7:1</p>
          <p>AAA, 1.4.6. Muted body copy is held to the same figure, not to AA.</p>
        </Card>
        <Card title="Captions and hints" :title-level="3">
          <p class="site-gate__figure">4.5:1</p>
          <p>AA, 1.4.3. Helper text only, never primary content.</p>
        </Card>
        <Card title="Borders and focus rings" :title-level="3">
          <p class="site-gate__figure">3:1</p>
          <p>
            1.4.11. The focus ring is 3 pixels with a 2 pixel offset, declared at 3:1 against both
            the control and the offset behind it.
          </p>
        </Card>
        <Card title="Brand green on white" :title-level="3">
          <p class="site-gate__figure site-ratio">{{ tokens.facts.greenOnWhite }}:1</p>
          <p>
            PMS 561c, <code class="site-inline-code">{{ tokens.facts.brandGreen }}</code>. Measured
            by the build that produced this page.
          </p>
        </Card>
      </div>

      <Alert variant="info" title="The declaration is the specification" style="margin-block-start: var(--wsu-space-6)">
        Each requirement lives on the token, not in a test file. A hand-written test has one
        failure mode that matters: a colour added later, with no assertion written for it, passes
        because nothing looks for it. Here the build emits the declarations and the tests read
        them back, so an undeclared colour is visible as an omission rather than as a pass.
        <span style="display: block; margin-block-start: var(--wsu-space-3)">
          <Button variant="outline" as="a" href="/tokens/#contrast">
            Every pairing, measured
            <Icon name="chevron-right" />
          </Button>
        </span>
      </Alert>
    </section>

    <!-- ================================================== the decisions -->
    <section id="decisions" class="site-section">
      <h2>Decisions the system makes so an application does not have to</h2>
      <p class="site-section__lede">
        Each of these is a defect that will not reach production, because the component cannot
        produce it. Most of them are things WayneUI 1.x got wrong.
      </p>

      <div class="site-grid site-grid--wide">
        <Card v-for="item in DECISIONS" :key="item.title" :title="item.title" :title-level="3">
          <p><Badge variant="neutral">{{ item.criterion }}</Badge></p>
          <p>{{ item.body }}</p>
        </Card>
      </div>
    </section>

    <!-- ===================================================== the limits -->
    <section id="limits" class="site-section">
      <h2>Where it stops short</h2>
      <p class="site-section__lede">
        A system that only publishes the numbers that flatter it is one you cannot use the
        numbers from. These are on the page for the same reason the passing ones are.
      </p>

      <div class="site-stack">
        <Card v-for="limit in LIMITS" :key="limit.title" :title="limit.title" :title-level="3">
          <p>{{ limit.body }}</p>
        </Card>
      </div>
    </section>

    <!-- =================================================== reporting -->
    <section id="reporting" class="site-section">
      <h2>Reporting a defect</h2>
      <p class="site-section__lede">
        An accessibility defect in WayneUI is a defect in every application using it, so it is
        worth reporting even if you have worked around it locally. Reports are acknowledged
        within five working days.
      </p>
      <div class="site-row">
        <Button variant="primary" as="a" :href="`${DOCS}/accessibility`">
          The full statement
          <Icon name="external-link" />
        </Button>
        <Button variant="outline" as="a" :href="`${DOCS}/vpat`">
          Conformance report
          <Icon name="external-link" />
        </Button>
      </div>
    </section>
  </SiteShell>
</template>
