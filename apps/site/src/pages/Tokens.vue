<script setup>
/**
 * The palette, with every ratio measured at build time.
 *
 * src/generated/tokens.json is produced by scripts/generate-tokens.mjs from
 * packages/tokens/dist/tokens.json, using the same contrast module the token
 * test suite uses. No number on this page was typed by a person, and the
 * generator throws rather than rendering a pairing that misses its own
 * declared minimum.
 */
import { computed, ref } from 'vue'
import {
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
  Tabs,
} from '@waynestate/wayne-ui-vue'

import SiteShell from '../components/SiteShell.vue'
import PrimaryNav from '../components/PrimaryNav.vue'
import { DOCS, navFor } from '../lib/site.mjs'
import tokens from '../generated/tokens.json'

const nav = navFor('/tokens/')

const theme = ref('light')

const columns = [
  { key: 'pair', label: 'Foreground on background' },
  { key: 'measured', label: 'Measured', sortable: true },
  { key: 'min', label: 'Required', sortable: true },
  { key: 'headroom', label: 'Headroom', sortable: true },
  { key: 'label', label: 'Rule' },
]

const rows = computed(() =>
  tokens.pairs
    .filter((pair) => pair.theme === theme.value)
    .map((pair, index) => ({
      id: `${pair.theme}-${index}`,
      pair: pair.foreground.replace(/^semantic\.\w+\./, '') + ' on ' +
        pair.background.replace(/^semantic\.\w+\./, ''),
      measured: pair.measured,
      min: pair.min,
      headroom: pair.headroom,
      label: `${pair.label} ${pair.criterion}`,
      note: pair.note,
      fg: pair.foregroundValue,
      bg: pair.backgroundValue,
    })),
)

const sidebarItems = computed(() => [
  {
    heading: 'Palette',
    items: tokens.groups.map((group) => ({ label: group.title, href: `#${group.id}` })),
  },
  {
    heading: 'Measured',
    items: [
      { label: 'Contrast', href: '#contrast' },
      { label: 'Not gated', href: '#undeclared' },
    ],
  },
])
</script>

<template>
  <SiteShell current="/tokens/">
    <template #sidebar>
      <Sidebar label="Tokens">
        <template #primary-nav>
          <PrimaryNav :items="nav" />
        </template>
        <SidebarNav
          v-for="group in sidebarItems"
          :key="group.heading"
          :heading="group.heading"
          :items="group.items"
        />
      </Sidebar>
    </template>

    <Breadcrumbs :items="[{ label: 'WayneUI', href: '/' }, { label: 'Tokens' }]" />

    <!-- check-copy: allow -- `tokens.counts.colours` is the property name generate-tokens.mjs writes; not prose. -->
    <PageHeader
      title="Tokens"
      :subtitle="`${tokens.counts.tokens} tokens, ${tokens.counts.colours} of them colors, with ${tokens.counts.pairs} contrast requirements measured on every build`"
    >
    <!-- check-copy: end -->
      <template #actions>
        <Button variant="outline" as="a" :href="`${DOCS}/tokens`">
          Token reference
          <Icon name="external-link" />
        </Button>
      </template>
    </PageHeader>

    <div class="site-grid" style="margin-block-end: var(--wsu-space-8)">
      <!-- check-copy: allow -- `tokens.counts.colours` is the property name generate-tokens.mjs writes; not prose. -->
      <Stat label="Color tokens" :value="tokens.counts.colours" />
      <!-- check-copy: end -->
      <Stat label="Pairings gated" :value="tokens.counts.pairs" />
      <Stat label="Held to 7:1" :value="tokens.counts.aaa" />
      <Stat label="Brand green on white" :value="`${tokens.facts.greenOnWhite}:1`" />
    </div>

    <div class="site-callout" style="margin-block-end: var(--wsu-space-10)">
      <p>
        Contrast minima are declared on the tokens themselves, under
        <code class="site-inline-code">$extensions['wsu.contrast']</code>, naming the token they
        are measured against and the ratio they must clear. The build emits those declarations,
        the test suite reads them back, and this page measures them again with the same module.
      </p>
      <p>
        That arrangement exists because of one failure mode: a color added later, with no
        assertion written for it, passes because nothing looks for it. The declaration is the
        specification. The test only enforces it. Anything not declared is listed at the bottom
        of this page rather than left out of it.
      </p>
    </div>

    <!-- ================================================== the palette -->
    <section v-for="group in tokens.groups" :id="group.id" :key="group.id" class="site-section">
      <h2>{{ group.title }}</h2>
      <p class="site-section__lede">{{ group.lede }}</p>

      <ul class="site-swatches" style="list-style: none; margin: 0; padding: 0">
        <li v-for="item in group.items" :key="item.key" class="site-swatch">
          <!--
            The chip is decorative: the hex is written next to it as text, so
            nothing here is conveyed by color alone. It carries a border
            because #FFFFFF on the light surface and #000000 on the dark one
            would otherwise be invisible.
          -->
          <span class="site-swatch__chip" :style="{ backgroundColor: item.value }" aria-hidden="true" />
          <span class="site-swatch__text">
            <code class="site-swatch__name">{{ item.css }}</code>
            <span class="site-swatch__value">{{ item.value }}</span>
          </span>
        </li>
      </ul>
    </section>

    <!-- ================================================== the ratios -->
    <section id="contrast" class="site-section">
      <h2>Measured contrast</h2>
      <p class="site-section__lede">
        Every declared pairing, measured at build time. {{ tokens.counts.light }} in the light
        theme and {{ tokens.counts.dark }} in the dark one. Headroom is how much the measured
        ratio beats the declared minimum by; a small number is a pairing that would fail if the
        color moved.
      </p>

      <Tabs
        v-model="theme"
        :tabs="[
          { id: 'light', label: `Light theme, ${tokens.counts.light} pairings` },
          { id: 'dark', label: `Dark theme, ${tokens.counts.dark} pairings` },
        ]"
        label="Theme"
      >
        <template #light>
          <DataTable
            :caption="`Contrast requirements in the light theme, all ${tokens.counts.light} passing`"
            :columns="columns"
            :rows="rows"
            :row-header="false"
          >
            <template #cell-pair="{ row }">
              <span class="site-pair">
                <span
                  class="site-pair__sample"
                  :style="{ color: row.fg, backgroundColor: row.bg }"
                  aria-hidden="true"
                >Aa</span>
                <span>{{ row.pair }}</span>
              </span>
              <span v-if="row.note" class="site-note">{{ row.note }}</span>
            </template>
            <template #cell-measured="{ row }">
              <span class="site-ratio">{{ row.measured }}:1</span>
            </template>
            <template #cell-min="{ row }">
              <span class="site-ratio">{{ row.min }}:1</span>
            </template>
            <template #cell-headroom="{ row }">
              <span class="site-ratio">+{{ row.headroom.toFixed(2) }}</span>
            </template>
            <template #cell-label="{ row }">
              <Badge :variant="row.label.startsWith('AAA') ? 'success' : 'neutral'">
                {{ row.label }}
              </Badge>
            </template>
          </DataTable>
        </template>

        <template #dark>
          <DataTable
            :caption="`Contrast requirements in the dark theme, all ${tokens.counts.dark} passing`"
            :columns="columns"
            :rows="rows"
            :row-header="false"
          >
            <template #cell-pair="{ row }">
              <span class="site-pair">
                <span
                  class="site-pair__sample"
                  :style="{ color: row.fg, backgroundColor: row.bg }"
                  aria-hidden="true"
                >Aa</span>
                <span>{{ row.pair }}</span>
              </span>
              <span v-if="row.note" class="site-note">{{ row.note }}</span>
            </template>
            <template #cell-measured="{ row }">
              <span class="site-ratio">{{ row.measured }}:1</span>
            </template>
            <template #cell-min="{ row }">
              <span class="site-ratio">{{ row.min }}:1</span>
            </template>
            <template #cell-headroom="{ row }">
              <span class="site-ratio">+{{ row.headroom.toFixed(2) }}</span>
            </template>
            <template #cell-label="{ row }">
              <Badge :variant="row.label.startsWith('AAA') ? 'success' : 'neutral'">
                {{ row.label }}
              </Badge>
            </template>
          </DataTable>
        </template>
      </Tabs>
    </section>

    <!-- ==================================================== the gold -->
    <!--
      gold-rule, not gold. The ramps above are rendered from the generated
      groups and one of them is already called gold, so naming this heading the
      same thing gave the page two of them. aria-labelledby resolves to the
      first, which meant this section announced itself as the whole ramp: four
      hundred characters of swatch values read out as the name of a region
      about why gold is never a text color.
    -->
    <section class="site-section" aria-labelledby="gold-rule">
      <h2 id="gold-rule">The gold rule</h2>
      <div class="site-grid site-grid--wide">
        <Card title="Why gold is never a text color" :title-level="3">
          <p>
            PMS 1225c, <code class="site-inline-code">{{ tokens.facts.brandGold }}</code>, measures
            <strong class="site-ratio">{{ tokens.facts.whiteOnGold }}:1</strong> against white.
            White text on gold is the single most likely branding mistake in a Wayne State
            application, so the token suite asserts that it fails rather than trusting anyone to
            remember.
          </p>
          <p>
            The paired <code class="site-inline-code">--wsu-accent-on</code> measures
            <strong class="site-ratio">{{ tokens.facts.onAccentOnGold }}:1</strong> on the same
            gold, which clears 7:1.
          </p>
        </Card>

        <Card title="Where the brand sits" :title-level="3">
          <p>
            PMS 561c is <code class="site-inline-code">{{ tokens.facts.brandGreen }}</code> at
            <code class="site-inline-code">green-400</code>, not at
            <code class="site-inline-code">green-700</code> where a stock Tailwind palette puts a
            primary. The ramps match
            <code class="site-inline-code">waynestate/base-site</code> stop for stop, so a C&amp;IT
            developer and a marketing developer saying "green-400" mean the same color.
          </p>
          <p>
            It measures <strong class="site-ratio">{{ tokens.facts.greenOnWhite }}:1</strong> on
            white and <strong class="site-ratio">{{ tokens.facts.whiteOnGreen }}:1</strong> the
            other way, which are the same number, because contrast is symmetric.
          </p>
        </Card>

        <Card title="The tightest pairing in the system" :title-level="3">
          <p>
            <code class="site-inline-code">{{ tokens.facts.lowest.foreground }}</code>
            on
            <code class="site-inline-code">{{ tokens.facts.lowest.background }}</code>
            measures <strong class="site-ratio">{{ tokens.facts.lowest.measured }}:1</strong>
            against a declared minimum of
            <span class="site-ratio">{{ tokens.facts.lowest.min }}:1</span>.
          </p>
          <p>
            Worth knowing which pairing is closest to its floor, because that is the one a
            palette change breaks first.
          </p>
        </Card>
      </div>
    </section>

    <!-- ================================================= not gated -->
    <section id="undeclared" class="site-section">
      <h2>Semantic colors with no contrast declaration</h2>
      <p class="site-section__lede">
        {{ tokens.counts.undeclared }} of them. These are colors that participate in no declared
        pairing, so no test measures them. Some are legitimately not a foreground or a background
        for anything, and some are a gap. They are listed because the alternative is that nobody
        finds out which is which.
      </p>
      <ul class="site-notes">
        <li v-for="key in tokens.undeclared" :key="key">
          <code class="site-inline-code">{{ key }}</code>
        </li>
      </ul>
    </section>
  </SiteShell>
</template>
