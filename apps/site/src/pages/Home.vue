<script setup>
/**
 * The front page.
 *
 * A member-style marketing page, in the family of WELD's and PROCTOR's: one
 * metaphor (the frame, with the gold label tab), real WayneUI components and
 * tokens all the way down, and nothing on it transcribed. The figures come
 * from the generated data the overview page reads; the code samples come from
 * PATHS.
 *
 * The page is complete without its script. front.js only adds what moves (the
 * hung pictures swap, the numbers count up, the wipe scrubs, the wall flips
 * theme with a circular reveal), and all of it stands down for
 * prefers-reduced-motion. It starts in onMounted because this page is rendered
 * by Vue and its elements do not exist before that.
 *
 * The overview (what this page used to say) is at /overview/.
 */
import { computed, onMounted, ref } from 'vue'
import { Sidebar, SidebarNav, Tabs } from '@waynestate/wayne-ui-vue'

import SiteShell from '../components/SiteShell.vue'
import PrimaryNav from '../components/PrimaryNav.vue'
import { navFor, PATHS } from '../lib/site.mjs'
import tokens from '../generated/tokens.json'
import gallery from '../generated/gallery-summary.json'
import gates from '../generated/gates.json'

const nav = navFor('/')

const facts = {
  components: gallery.counts.components,
  classesInContract: gallery.counts.classesInContract,
  pairs: tokens.counts.pairs,
  aaa: tokens.counts.aaa,
  greenOnWhite: tokens.facts.greenOnWhite.toFixed(2),
  tests: gates.browserTests,
}

const paths = Object.fromEntries(PATHS.map((path) => [path.id, path]))

const TAB_LABELS = {
  'static-html': 'Static HTML',
  'raw-php': 'Raw PHP',
  'laravel-blade': 'Laravel and Blade',
  'laravel-inertia': 'Vue and Inertia',
}
const pathTabs = computed(() =>
  PATHS.map((path) => ({ id: path.id, label: TAB_LABELS[path.id] ?? path.title, code: path.code })),
)
const activePath = ref(PATHS[0].id)

const sections = [
  {
    heading: 'On this page',
    items: [
      { label: 'Four paths, one markup', href: '#frame' },
      { label: 'The party', href: '#party' },
      { label: 'Install paths', href: '#paths' },
      { label: 'Accessibility is a gate', href: '#gate' },
      { label: 'Upgrade from 1.x', href: '#upgrade' },
      { label: 'For your agent', href: '#agents' }
    ],
  },
  {
    heading: 'More',
    items: [{ label: 'Overview', href: '/overview/' }],
  },
]

onMounted(async () => {
  const { initFront } = await import('../front/front.js')
  initFront()
})
</script>

<template>
  <SiteShell current="/">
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

    <div class="front">

  <!-- ============================================================ hero -->
  <section class="hero" aria-labelledby="hero-title">
    <div class="front__wrap hero__grid">

      <div class="hero__copy">
        <p class="eyebrow">The Wayne State app stack, project 0</p>
        <h1 class="hero__title" id="hero-title">
          <span class="hero__line"><span class="hero__word" style="--i:0">Same</span> <span class="hero__word" style="--i:1">frame.</span></span>
          <span class="hero__line"><span class="hero__word" style="--i:2">Every</span> <span class="hero__word hero__word--gold" style="--i:3">app.</span></span>
        </h1>
        <p class="hero__lede">WayneUI is the design system every Wayne State application hangs in: one set of brand tokens, one set of components, and four ways to use them. It replaces the Bootstrap 3 and jQuery package that has been in these applications since 2017.</p>

        <div class="hero__actions">
          <a class="wsu-btn wsu-btn--primary wsu-btn--lg" href="#paths">Pick your path
            <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-chevron-right"/></svg></a>
          <a class="wsu-btn wsu-btn--outline wsu-btn--lg" href="/components/">See every component</a>
        </div>
        <p class="hero__links">
          <a class="front__link" href="/overview/">Overview</a>
          <a class="front__link" href="/docs/">Documentation</a>
          <a class="front__link" href="https://git.wayne.edu/enterprise-apps/wayne-ui">Repository</a>
          <button class="front__link front__link--button" type="button" data-flip hidden>Flip the wall</button>
        </p>
        <nav class="ar-page hero__agent" aria-labelledby="hero-agent-label" data-ar-page>
          <p class="ar-page__label" id="hero-agent-label">For your agent</p>
          <ul class="ar-page__list">
            <li><a class="ar-page__link" href="#agents">Prompts</a></li>
            <li><a class="ar-page__link" href="/index.md" type="text/markdown">This page as Markdown</a></li>
            <li><a class="ar-page__link" href="/llms.txt">llms.txt</a></li>
          </ul>
        </nav>
      </div>

      <!-- The wall. Four apps hang in the same frame; the frame, the tab and the tokens never change. -->
      <div class="wall" data-wall>
        <div class="wall__stage" data-wall-stage>

          <figure class="frame frame--big" data-parallax="1">
            <div class="frame__nail" aria-hidden="true"></div>
            <div class="wsu-window wsu-window--bordered frame__window">
              <div class="wsu-window__bar">
                <span class="wsu-window__dots" aria-hidden="true"></span>
                <span class="wsu-window__title">Course Registration</span>
              </div>
              <div class="wsu-window__content">
                <div class="scenes" data-scenes>

                  <div class="scene is-active" data-scene="Registration">
                    <p class="scene__title">Select courses</p>
                    <div class="scene__stats">
                      <div class="wsu-stat"><span class="wsu-stat__label">Credits enrolled</span><span class="wsu-stat__value">12</span></div>
                      <div class="wsu-stat"><span class="wsu-stat__label">Holds</span><span class="wsu-stat__value">1</span></div>
                    </div>
                    <div class="wsu-alert wsu-alert--warning" role="presentation">
                      <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-triangle-alert"/></svg>
                      <div class="wsu-alert__body"><p class="wsu-alert__title">Advising hold</p><p>Meet an advisor before registering for more than 12 credits.</p></div>
                    </div>
                    <table class="wsu-table scene__table">
                      <caption class="wsu-sr-only">Available courses</caption>
                      <thead><tr><th scope="col">Course</th><th scope="col">Seats</th><th scope="col">Status</th></tr></thead>
                      <tbody>
                        <tr><th scope="row">CSC 2110</th><td>12 of 40</td><td><span class="wsu-badge wsu-badge--success">Open</span></td></tr>
                        <tr><th scope="row">MAT 2010</th><td>0 of 35</td><td><span class="wsu-badge wsu-badge--danger">Closed</span></td></tr>
                        <tr><th scope="row">ENG 3050</th><td>4 of 25</td><td><span class="wsu-badge wsu-badge--accent">Waitlist</span></td></tr>
                      </tbody>
                    </table>
                  </div>

                  <div class="scene" data-scene="Parking permits" aria-hidden="true" inert>
                    <p class="scene__title">Parking permits</p>
                    <div class="scene__stats">
                      <div class="wsu-stat"><span class="wsu-stat__label">Permit</span><span class="wsu-stat__value">Lot 5</span></div>
                      <div class="wsu-stat"><span class="wsu-stat__label">Days left</span><span class="wsu-stat__value">41</span></div>
                    </div>
                    <progress class="wsu-progress wsu-progress--brand" value="324" max="365" aria-label="Permit year elapsed"></progress>
                    <div class="wsu-alert wsu-alert--success" role="presentation">
                      <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-circle-check"/></svg>
                      <div class="wsu-alert__body"><p class="wsu-alert__title">Permit active</p><p>Your plate is on file for the winter term.</p></div>
                    </div>
                    <table class="wsu-table scene__table">
                      <caption class="wsu-sr-only">Vehicles</caption>
                      <thead><tr><th scope="col">Plate</th><th scope="col">Lot</th><th scope="col">Status</th></tr></thead>
                      <tbody>
                        <tr><th scope="row">DJK 4821</th><td>Lot 5</td><td><span class="wsu-badge wsu-badge--success">Active</span></td></tr>
                        <tr><th scope="row">BQR 0937</th><td>Lot 2</td><td><span class="wsu-badge wsu-badge--neutral">Expired</span></td></tr>
                      </tbody>
                    </table>
                    <p class="scene__actions"><span class="wsu-btn wsu-btn--primary wsu-btn--sm">Renew permit</span><span class="wsu-btn wsu-btn--outline wsu-btn--sm">Add vehicle</span></p>
                  </div>

                  <div class="scene" data-scene="Facilities requests" aria-hidden="true" inert>
                    <p class="scene__title">Facilities requests</p>
                    <div class="scene__stats">
                      <div class="wsu-stat"><span class="wsu-stat__label">Open</span><span class="wsu-stat__value">7</span></div>
                      <div class="wsu-stat"><span class="wsu-stat__label">Closed this week</span><span class="wsu-stat__value">12</span></div>
                    </div>
                    <ol class="wsu-timeline">
                      <li class="wsu-timeline__item"><span class="wsu-timeline__marker" aria-hidden="true"></span><time class="wsu-timeline__time" datetime="2027-01-11">Jan 11</time><p class="wsu-timeline__title">Request filed: lab 214 projector</p></li>
                      <li class="wsu-timeline__item"><span class="wsu-timeline__marker" aria-hidden="true"></span><time class="wsu-timeline__time" datetime="2027-01-12">Jan 12</time><p class="wsu-timeline__title">Technician assigned</p></li>
                      <li class="wsu-timeline__item"><span class="wsu-timeline__marker" aria-hidden="true"></span><time class="wsu-timeline__time" datetime="2027-01-13">Jan 13</time><p class="wsu-timeline__title">Bulb replaced, request closed</p></li>
                    </ol>
                    <p class="scene__actions"><span class="wsu-status-dot wsu-status-dot--success"><span class="wsu-status-dot__dot" aria-hidden="true"></span>Closed</span><span class="wsu-btn wsu-btn--outline wsu-btn--sm">New request</span></p>
                  </div>

                  <div class="scene" data-scene="Directory" aria-hidden="true" inert>
                    <p class="scene__title">Directory</p>
                    <div class="scene__stats">
                      <div class="wsu-stat"><span class="wsu-stat__label">People</span><span class="wsu-stat__value">4,812</span></div>
                      <div class="wsu-stat"><span class="wsu-stat__label">Departments</span><span class="wsu-stat__value">96</span></div>
                    </div>
                    <table class="wsu-table scene__table">
                      <caption class="wsu-sr-only">Directory results</caption>
                      <thead><tr><th scope="col">Name</th><th scope="col">Office</th><th scope="col">Availability</th></tr></thead>
                      <tbody>
                        <tr><th scope="row">Jane Rivera</th><td>Advising</td><td><span class="wsu-status-dot wsu-status-dot--success"><span class="wsu-status-dot__dot" aria-hidden="true"></span>In</span></td></tr>
                        <tr><th scope="row">Marcus Webb</th><td>Registrar</td><td><span class="wsu-status-dot wsu-status-dot--danger"><span class="wsu-status-dot__dot" aria-hidden="true"></span>Out</span></td></tr>
                        <tr><th scope="row">Priya Nair</th><td>Help Desk</td><td><span class="wsu-status-dot wsu-status-dot--neutral"><span class="wsu-status-dot__dot" aria-hidden="true"></span>Remote</span></td></tr>
                      </tbody>
                    </table>
                    <p class="scene__actions"><span class="wsu-btn wsu-btn--primary wsu-btn--sm">Search</span><span class="wsu-btn wsu-btn--ghost wsu-btn--sm">Clear</span></p>
                  </div>

                </div>
              </div>
            </div>
            <!-- The label tab: the one thing that tells you which picture is hanging. -->
            <figcaption class="frame__tab"><span class="frame__tab-text" data-tab-text>Registration</span></figcaption>
          </figure>

          <figure class="frame frame--phone" data-parallax="1.6">
            <div class="frame__nail" aria-hidden="true"></div>
            <div class="wsu-phone frame__phone" role="group" aria-label="The same application on a phone">
              <span class="wsu-phone__notch" aria-hidden="true"></span>
              <div class="wsu-phone__screen">
                <!-- The screen stays dark in both themes, so the pictures read the dark tokens. -->
                <div class="scenes scenes--phone" data-scenes data-theme="wsu-dark">
                  <div class="scene is-active" data-scene="Registration">
                    <p class="scene__title">Select courses</p>
                    <div class="wsu-stat"><span class="wsu-stat__label">Credits enrolled</span><span class="wsu-stat__value">12</span></div>
                    <p><span class="wsu-badge wsu-badge--success">CSC 2110 open</span></p>
                    <p><span class="wsu-badge wsu-badge--accent">ENG 3050 waitlist</span></p>
                  </div>
                  <div class="scene" data-scene="Parking permits" aria-hidden="true" inert>
                    <p class="scene__title">Parking permits</p>
                    <div class="wsu-stat"><span class="wsu-stat__label">Days left</span><span class="wsu-stat__value">41</span></div>
                    <p><span class="wsu-badge wsu-badge--success">Lot 5 active</span></p>
                    <p><span class="wsu-btn wsu-btn--primary wsu-btn--sm">Renew</span></p>
                  </div>
                  <div class="scene" data-scene="Facilities requests" aria-hidden="true" inert>
                    <p class="scene__title">Facilities</p>
                    <div class="wsu-stat"><span class="wsu-stat__label">Open</span><span class="wsu-stat__value">7</span></div>
                    <p><span class="wsu-status-dot wsu-status-dot--success"><span class="wsu-status-dot__dot" aria-hidden="true"></span>Lab 214 closed</span></p>
                    <p><span class="wsu-btn wsu-btn--outline wsu-btn--sm">New request</span></p>
                  </div>
                  <div class="scene" data-scene="Directory" aria-hidden="true" inert>
                    <p class="scene__title">Directory</p>
                    <div class="wsu-stat"><span class="wsu-stat__label">People</span><span class="wsu-stat__value">4,812</span></div>
                    <p><span class="wsu-status-dot wsu-status-dot--success"><span class="wsu-status-dot__dot" aria-hidden="true"></span>Jane Rivera, in</span></p>
                    <p><span class="wsu-btn wsu-btn--primary wsu-btn--sm">Search</span></p>
                  </div>
                </div>
              </div>
            </div>
            <figcaption class="frame__tab frame__tab--small" aria-hidden="true"><span class="frame__tab-text" data-tab-text-small>Registration</span></figcaption>
          </figure>

        </div>

        <!-- Picking a picture is for everyone; JS shows these. Without it the first picture stays hung. -->
        <div class="wall__controls" data-wall-controls hidden>
          <button class="wsu-btn wsu-btn--ghost wsu-btn--icon" type="button" data-wall-pause aria-pressed="false">
            <span data-wall-pause-label class="wsu-sr-only">Pause the pictures</span>
            <svg class="wsu-icon" aria-hidden="true" data-pause-icon="pause"><use href="/assets/wayne-ui/icons.svg#wsu-pause"/></svg>
            <svg class="wsu-icon" aria-hidden="true" data-pause-icon="play" hidden><use href="/assets/wayne-ui/icons.svg#wsu-play"/></svg>
          </button>
          <!-- front.css sets list-style: none on .wall__dots, and VoiceOver then drops the implicit
               list role; the explicit one is what keeps it a list, so it is not redundant. -->
          <!-- eslint-disable-next-line vuejs-accessibility/no-redundant-roles -->
          <ul class="wall__dots" role="list">
            <li><button type="button" class="wall__dot" data-wall-dot="0" aria-pressed="true">Registration</button></li>
            <li><button type="button" class="wall__dot" data-wall-dot="1" aria-pressed="false">Parking permits</button></li>
            <li><button type="button" class="wall__dot" data-wall-dot="2" aria-pressed="false">Facilities requests</button></li>
            <li><button type="button" class="wall__dot" data-wall-dot="3" aria-pressed="false">Directory</button></li>
          </ul>
        </div>
      </div>
    </div>

    <div class="front__wrap">
      <dl class="facts">
        <div class="facts__item"><dt>consumer paths, one set of markup</dt><dd>4</dd></div>
        <div class="facts__item"><dt>components in the gallery</dt><dd :data-count="facts.components">{{ facts.components }}</dd></div>
        <div class="facts__item"><dt>color pairings measured every build</dt><dd :data-count="facts.pairs">{{ facts.pairs }}</dd></div>
        <div class="facts__item"><dt>brand green on white, gated in CI</dt><dd :data-count="facts.greenOnWhite" data-suffix=":1" data-decimals="2">{{ facts.greenOnWhite }}:1</dd></div>
        <div class="facts__item"><dt>accessibility tests, none allowed to fail</dt><dd :data-count="facts.tests">{{ facts.tests }}</dd></div>
      </dl>
    </div>
  </section>

  <!-- ===================================================== four paths, one markup -->
  <section class="section" id="frame" aria-labelledby="frame-title">
    <div class="front__wrap">
      <div class="section__head" data-reveal>
        <p class="eyebrow">What it is</p>
        <h2 id="frame-title">One contract. Four ways to hang it.</h2>
        <p>The static HTML templates are the contract. Vue, Blade and the framework-free PHP helpers are each tested against the markup extracted from them, not against anyone's memory, so all four emit the same classes, the same ARIA and the same <code>data-wsu-*</code> hooks. Pick the path you are already on; the page is the same.</p>
      </div>

      <div class="trio" data-reveal>
        <div class="trio__item"><h3>One set of tokens</h3><p>Brand green and gold, type, space and contrast, declared once and read by every path. A color added without a declared pairing is a color that fails the build.</p></div>
        <div class="trio__item"><h3>One set of components</h3><p>{{ facts.components }} of them, from Alert to Window, each with its accessibility reasoning written next to it.</p></div>
        <div class="trio__item"><h3>One contract</h3><p>{{ facts.classesInContract }} classes extracted from the two templates. A component is not finished until all four paths emit the same thing.</p></div>
      </div>

      <div class="same" data-reveal>
        <Tabs v-model="activePath" :tabs="pathTabs" label="The same button on each path">
          <template v-for="tab in pathTabs" :key="tab.id" #[tab.id]>
            <pre class="same__code" tabindex="0" role="region" :aria-label="`${tab.label} source`"><code>{{ tab.code }}</code></pre>
          </template>
        </Tabs>
      </div>
      <div class="same__result" data-reveal>
        <p class="same__result-label">What every one of them emits</p>
        <p class="same__result-row">
          <button class="wsu-btn wsu-btn--primary" type="button" data-pulse>Add course</button>
          <code class="same__markup">&lt;button class="wsu-btn wsu-btn--primary"&gt;</code>
        </p>
        <ul class="agree" aria-label="Agreement with the markup contract">
          <li class="agree__item" style="--i:0"><span class="wsu-badge wsu-badge--success">Static HTML agrees</span></li>
          <li class="agree__item" style="--i:1"><span class="wsu-badge wsu-badge--success">Raw PHP agrees</span></li>
          <li class="agree__item" style="--i:2"><span class="wsu-badge wsu-badge--success">Blade agrees</span></li>
          <li class="agree__item" style="--i:3"><span class="wsu-badge wsu-badge--success">Vue agrees</span></li>
        </ul>
      </div>
    </div>
  </section>

  <!-- ============================================================ the party -->
  <section class="section section--party" id="party" aria-labelledby="party-title">
    <div class="front__wrap">
      <div class="section__head" data-reveal>
        <p class="eyebrow">The Wayne State app stack</p>
        <h2 id="party-title">Wayne's World, stack edition</h2>
        <p>WayneUI is project 0, the interface layer: the page every one of these applications renders. The other members hang around it. Each one is a small frame with its own mark on a gold tab, and a line on how it touches WayneUI.</p>
      </div>

      <ol class="journey" data-journey data-reveal aria-label="A request, in order">
        <li class="journey__stop" style="--i:0"><span class="journey__name">HELMET</span><span class="journey__role">sets security headers</span></li>
        <li class="journey__stop" style="--i:1"><span class="journey__name">SESAME</span><span class="journey__role">signs the user in</span></li>
        <li class="journey__stop journey__stop--us" style="--i:2"><span class="journey__name">WayneUI</span><span class="journey__role">renders the page</span></li>
        <li class="journey__stop" style="--i:3"><span class="journey__name">PROCTOR</span><span class="journey__role">checks the code</span></li>
        <li class="journey__stop" style="--i:4"><span class="journey__name">Preflight</span><span class="journey__role">runs CI</span></li>
        <li class="journey__stop" style="--i:5"><span class="journey__name">Squire</span><span class="journey__role">deploys</span></li>
      </ol>

      <!-- front.css sets list-style: none on .hang, and VoiceOver then drops the implicit
           list role; the explicit one is what keeps it a list, so it is not redundant. -->
      <!-- eslint-disable-next-line vuejs-accessibility/no-redundant-roles -->
      <ul class="hang" role="list">
        <li class="hang__item hang__item--us" style="--i:0">
          <a class="hang__link" href="/">
            <span class="hang__frame"><img src="/brand/mark.svg" width="96" height="96" alt="WayneUI logo: a rounded frame around a solid shape, with a gold tab on the lower edge"></span>
            <span class="hang__tab">WayneUI</span>
            <span class="hang__line">The frame. Brand tokens, {{ facts.components }} components and the markup contract that every path is tested against.</span>
          </a>
        </li>
        <li class="hang__item" style="--i:1"><a class="hang__link" href="https://weld.apps.wayne.edu/"><span class="hang__frame"><img src="/assets/front/marks/weld.png" width="96" height="96" alt="WELD logo: a welder's helmet"></span><span class="hang__tab">WELD</span><span class="hang__line">The Laravel, Inertia and Vue app with all of this already set up. Uses WayneUI's Vue path and its Blade layouts.</span></a></li>
        <li class="hang__item" style="--i:2"><a class="hang__link" href="https://sourdough.apps.wayne.edu/"><span class="hang__frame"><img src="/assets/front/marks/sourdough.png" width="96" height="96" alt="Sourdough logo"></span><span class="hang__tab">Sourdough</span><span class="hang__line">Starts new apps with the stack already in place, raw PHP today, using WayneUI's standalone files.</span></a></li>
        <li class="hang__item" style="--i:3"><a class="hang__link" href="https://helmet.apps.wayne.edu/"><span class="hang__frame"><img src="/assets/front/marks/helmet.png" width="96" height="96" alt="HELMET logo"></span><span class="hang__tab">HELMET</span><span class="hang__line">Security headers and the CSP on every response an app sends.</span></a></li>
        <li class="hang__item" style="--i:4"><a class="hang__link" href="https://sesame.apps.wayne.edu/"><span class="hang__frame"><img src="/assets/front/marks/sesame.png" width="96" height="96" alt="SESAME logo"></span><span class="hang__tab">SESAME</span><span class="hang__line">Sign-in through CAS, Entra ID or Drawbridge, in front of the WayneUI page.</span></a></li>
        <li class="hang__item" style="--i:5"><a class="hang__link" href="https://proctor.apps.wayne.edu/"><span class="hang__frame"><img src="/assets/front/marks/proctor.png" width="96" height="96" alt="PROCTOR logo"></span><span class="hang__tab">PROCTOR</span><span class="hang__line">Checks the code before it ships, and warns about an outdated or forked WayneUI.</span></a></li>
        <li class="hang__item" style="--i:6"><a class="hang__link" href="https://preflight.apps.wayne.edu/"><span class="hang__frame"><img src="/assets/front/marks/preflight.png" width="96" height="96" alt="Preflight logo"></span><span class="hang__tab">Preflight</span><span class="hang__line">GitLab CI components. Running WayneUI's accessibility gate on your app's rendered pages is planned.</span></a></li>
        <li class="hang__item" style="--i:7"><a class="hang__link" href="https://booster.apps.wayne.edu/"><span class="hang__frame"><img src="/assets/front/marks/booster.png" width="96" height="96" alt="Booster logo"></span><span class="hang__tab">Booster</span><span class="hang__line">Upgrades an app in hops, and carries the WayneUI 1.x to 2.x jump as an opt-in hop.</span></a></li>
        <li class="hang__item" style="--i:8"><a class="hang__link" href="https://advisor.apps.wayne.edu/"><span class="hang__frame"><img src="/assets/front/marks/advisor.png" width="96" height="96" alt="ADVISOR logo"></span><span class="hang__tab">ADVISOR</span><span class="hang__line">The stack's MCP server: read-only answers from the stack's own docs and policy instead of from memory.</span></a></li>
        <li class="hang__item" style="--i:9"><a class="hang__link" href="https://creed.apps.wayne.edu/"><span class="hang__frame"><img src="/assets/front/marks/creed.png" width="96" height="96" alt="CREED logo"></span><span class="hang__tab">CREED</span><span class="hang__line">The written standards and policy.json that PROCTOR, Rollcall and ADVISOR read.</span></a></li>
        <li class="hang__item" style="--i:10"><a class="hang__link" href="https://rollcall.apps.wayne.edu/"><span class="hang__frame"><img src="/assets/front/marks/rollcall.png" width="96" height="96" alt="Rollcall logo"></span><span class="hang__tab">Rollcall</span><span class="hang__line">Every app answers present, with its versions. It only reports.</span></a></li>
        <li class="hang__item" style="--i:11"><a class="hang__link" href="https://squire.apps.wayne.edu/"><span class="hang__frame"><img src="/assets/front/marks/squire.png" width="96" height="96" alt="Squire logo"></span><span class="hang__tab">Squire</span><span class="hang__line">The deploy kit for Citadel.</span></a></li>
        <li class="hang__item" style="--i:12"><a class="hang__link" href="https://drawbridge.apps.wayne.edu/"><span class="hang__frame"><img src="/assets/front/marks/drawbridge.png" width="96" height="96" alt="Drawbridge logo"></span><span class="hang__tab">Drawbridge</span><span class="hang__line">One sign-in client for every app on Citadel.</span></a></li>
        <li class="hang__item" style="--i:13"><a class="hang__link" href="https://pinstripe.apps.wayne.edu/"><span class="hang__frame"><img src="/assets/front/marks/pinstripe.png" width="96" height="96" alt="Pinstripe logo"></span><span class="hang__tab">Pinstripe</span><span class="hang__line">The code style presets. It keeps your PHP tidy and leaves the interface to WayneUI.</span></a></li>
      </ul>
    </div>
  </section>

  <!-- ============================================================ install paths -->
  <section class="section" id="paths" aria-labelledby="paths-title">
    <div class="front__wrap">
      <div class="section__head" data-reveal>
        <p class="eyebrow">Start here</p>
        <h2 id="paths-title">Pick the path you are already on</h2>
        <p>WayneUI does not ask an application to change how it is built. Least infrastructure first.</p>
      </div>

      <div class="paths">
        <article class="path" data-reveal style="--i:0">
          <h3>Static HTML</h3>
          <p>{{ paths['static-html'].lede }}</p>
          <pre class="wsu-terminal" tabindex="0" role="region" aria-label="Static HTML setup"><code class="wsu-terminal__line"><span class="wsu-terminal__prompt" aria-hidden="true">&gt;</span>&lt;link rel="stylesheet" href="https://wayneui.apps.wayne.edu/v2/wayne-ui.css"&gt;</code><code class="wsu-terminal__line"><span class="wsu-terminal__prompt" aria-hidden="true">&gt;</span>&lt;script type="module" src="https://wayneui.apps.wayne.edu/v2/wayne-ui-theme.js"&gt;&lt;/script&gt;</code></pre>
          <a class="wsu-btn wsu-btn--outline" href="/docs/guide/static-html">Static HTML guide</a>
        </article>
        <article class="path" data-reveal style="--i:1">
          <h3>Raw PHP</h3>
          <p>{{ paths['raw-php'].lede }}</p>
          <pre class="wsu-terminal" tabindex="0" role="region" aria-label="Raw PHP setup"><code class="wsu-terminal__line"><span class="wsu-terminal__prompt" aria-hidden="true">&gt;</span>{{ paths['raw-php'].install }}</code></pre>
          <a class="wsu-btn wsu-btn--outline" href="/docs/guide/raw-php">Raw PHP guide</a>
        </article>
        <article class="path" data-reveal style="--i:2">
          <h3>Laravel and Blade</h3>
          <p>{{ paths['laravel-blade'].lede }}</p>
          <pre class="wsu-terminal" tabindex="0" role="region" aria-label="Laravel and Blade setup"><code class="wsu-terminal__line"><span class="wsu-terminal__prompt" aria-hidden="true">$</span>{{ paths['laravel-blade'].install }}</code><code class="wsu-terminal__line"><span class="wsu-terminal__prompt" aria-hidden="true">$</span>php artisan wayne-ui:install</code></pre>
          <a class="wsu-btn wsu-btn--outline" href="/docs/guide/laravel-blade">Blade guide</a>
        </article>
        <article class="path" data-reveal style="--i:3">
          <h3>Laravel, Inertia and Vue</h3>
          <p>{{ paths['laravel-inertia'].lede }}</p>
          <pre class="wsu-terminal" tabindex="0" role="region" aria-label="Vue setup"><code class="wsu-terminal__line"><span class="wsu-terminal__prompt" aria-hidden="true">$</span>{{ paths['laravel-inertia'].install }}</code></pre>
          <a class="wsu-btn wsu-btn--outline" href="/docs/guide/laravel-inertia">Inertia and Vue guide</a>
        </article>
      </div>
      <p class="paths__more" data-reveal>Starting a new app instead? <a class="front__link" href="https://weld.apps.wayne.edu/">WELD</a> and <a class="front__link" href="https://sourdough.apps.wayne.edu/">Sourdough</a> start one with WayneUI already wired in. The two page shells, internal and publicly accessible, are on the <a class="front__link" href="/templates/">templates page</a>.</p>
    </div>
  </section>

  <!-- ============================================================ gate -->
  <section class="section section--gate" id="gate" aria-labelledby="gate-title">
    <div class="front__wrap gate">
      <div class="gate__copy" data-reveal>
        <p class="eyebrow">Accessibility is a gate</p>
        <h2 id="gate-title">Hang it straight, then prove it.</h2>
        <p>These are pipeline jobs, not intentions. Nothing in the accessibility stages is allowed to fail, and no job downgrades a violation to a warning. A color added to the tokens without a declared contrast pairing fails the build.</p>
        <p><a class="wsu-btn wsu-btn--primary" href="/accessibility/">The numbers in full
          <svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-chevron-right"/></svg></a></p>
      </div>
      <div class="gate__level" data-reveal>
        <!-- A spirit level. Decorative: the figures beside it say everything it does. -->
        <div class="level" aria-hidden="true" data-level>
          <span class="level__cap"></span>
          <span class="level__vial"><span class="level__ticks"></span><span class="level__bubble"></span></span>
          <span class="level__cap"></span>
        </div>
        <dl class="gate__figures">
          <div><dt>Contrast</dt><dd>{{ facts.pairs }} pairings, {{ facts.aaa }} held to 7:1</dd></div>
          <div><dt>axe-core</dt><dd>Zero violations, in both themes at 320, 768 and 1440 pixels</dd></div>
          <div><dt>Lighthouse</dt><dd>100, and a lower score stops the build</dd></div>
          <div><dt>Markup contract</dt><dd>{{ facts.classesInContract }} classes, checked on all four paths</dd></div>
        </dl>
      </div>
    </div>
  </section>

  <!-- ============================================================ upgrade -->
  <section class="section" id="upgrade" aria-labelledby="upgrade-title">
    <div class="front__wrap">
      <div class="section__head" data-reveal>
        <p class="eyebrow">Still on 1.x?</p>
        <h2 id="upgrade-title">Same frame, new picture</h2>
        <p>The WayneUI before this one was written in 2017 as a Laravel package. It shipped Bootstrap 3.2.0 and jQuery 1.11.1, had one consumer path, and the last functional change was in 2019. It stopped, and the applications standing on it did not.</p>
      </div>

      <div class="wipe" data-wipe data-reveal>
        <div class="wipe__panel wipe__panel--new">
          <p class="wipe__label">WayneUI 2</p>
          <p class="wipe__title">Select courses</p>
          <div class="wipe__row"><button class="wsu-btn wsu-btn--primary" type="button" tabindex="-1">Add course</button><span class="wsu-badge wsu-badge--success">Open</span><span class="wsu-badge wsu-badge--accent">Waitlist</span></div>
          <div class="wsu-alert wsu-alert--warning" role="presentation"><svg class="wsu-icon" aria-hidden="true"><use href="/assets/wayne-ui/icons.svg#wsu-triangle-alert"/></svg><div class="wsu-alert__body"><p class="wsu-alert__title">Advising hold</p><p>Measured contrast, both themes, one contract.</p></div></div>
        </div>
        <div class="wipe__panel wipe__panel--old" aria-hidden="true">
          <p class="wipe__label">2017 to 2019</p>
          <p class="wipe__title">Select courses</p>
          <div class="wipe__row"><span class="old-btn">Add course</span><span class="old-label">Open</span><span class="old-label old-label--warn">Waitlist</span></div>
          <div class="old-alert"><strong>Advising hold</strong> Bootstrap 3.2.0, jQuery 1.11.1, color as the only cue.</div>
        </div>
        <label class="wipe__control wsu-sr-only" for="wipe-range">Compare 1.x with 2: drag to move the divider</label>
        <input class="wipe__range" id="wipe-range" type="range" min="0" max="100" value="50" data-wipe-range hidden>
        <div class="wipe__handle" aria-hidden="true"><span class="wipe__grip"></span></div>
      </div>

      <div class="wsu-table-wrap" tabindex="0" role="region" aria-labelledby="changed-caption" data-reveal>
        <table class="wsu-table changed">
          <caption id="changed-caption">What changed between the 2017 package and this one</caption>
          <thead><tr><th scope="col"><span class="wsu-sr-only">What</span></th><th scope="col">2017 to 2019</th><th scope="col">Now</th></tr></thead>
          <tbody>
            <tr><th scope="row">Consumer paths</th><td>One, and only if you were on Laravel</td><td>Four, from one set of markup</td></tr>
            <tr><th scope="row">Front end dependencies</th><td>Bootstrap 3.2.0 and jQuery 1.11.1, copied in and frozen there</td><td>Tailwind and daisyUI, declared and updated like anything else</td></tr>
            <tr><th scope="row">The university masthead</th><td>A copy, pasted once in 2017</td><td>A dependency, updated when they update it</td></tr>
            <tr><th scope="row">Accessibility</th><td>Asserted</td><td>Measured every release, in both themes</td></tr>
            <tr><th scope="row">Last functional change</th><td>2019</td><td>This release</td></tr>
          </tbody>
        </table>
      </div>

      <div class="upgrade" data-reveal>
        <ol class="wsu-timeline">
          <li class="wsu-timeline__item"><span class="wsu-timeline__marker" aria-hidden="true"></span><span class="wsu-timeline__time">Today</span><p class="wsu-timeline__title">Read <a class="front__link" href="https://git.wayne.edu/enterprise-apps/wayne-ui/-/blob/main/MIGRATING.md">MIGRATING.md</a>. It is the spec: the layout, the navigation helper, the breadcrumb calls and a class-name mapping.</p></li>
          <li class="wsu-timeline__item"><span class="wsu-timeline__marker" aria-hidden="true"></span><span class="wsu-timeline__time">This is a rewrite</span><p class="wsu-timeline__title">There is no compatibility shim and migrating is real work, because carrying the old class names forward would have meant carrying the reasons they were wrong.</p></li>
          <li class="wsu-timeline__item"><span class="wsu-timeline__marker" aria-hidden="true"></span><span class="wsu-timeline__time">Shipped</span><p class="wsu-timeline__title"><a class="front__link" href="https://booster.apps.wayne.edu/">Booster</a> 1.9.0 has a <code>wayneui-1-to-2</code> hop, opt-in with <code>--wayneui</code>, that rewrites what can be rewritten and lists the rest.</p></li>
          <li class="wsu-timeline__item"><span class="wsu-timeline__marker" aria-hidden="true"></span><span class="wsu-timeline__time">Shipped</span><p class="wsu-timeline__title"><a class="front__link" href="https://proctor.apps.wayne.edu/">PROCTOR</a> 0.6.0 warns about an outdated WayneUI (<code>wayneui-outdated</code>) and about forked views (<code>wayneui-forked-views</code>), and can fail the build on vendored copies when you opt in.</p></li>
        </ol>
      </div>
    </div>
  </section>

  <!-- ============================================================ agents -->
  <section class="section section--agents" id="agents" aria-labelledby="agents-title">
    <div class="front__wrap">
      <div class="section__head" data-reveal>
        <p class="eyebrow">Hand it to your agent</p>
        <h2 id="agents-title">Job tickets</h2>
        <p>One prompt for whatever coding agent you use. Copy it, or open it in your agent. It says what WayneUI already provides, what the agent must leave alone, and to ask you before it guesses.</p>
      </div>

      <div class="agents" data-reveal>
        <section class="ar-prompt ar-prompt--lead" id="prompt-get-started" aria-labelledby="prompt-get-started-title" data-ar-prompt>
          <header class="ar-prompt__head">
            <span class="ar-prompt__glyph" aria-hidden="true">&gt;_</span>
            <div>
              <p class="ar-prompt__kicker">Ticket U-1 · An app that is not on WayneUI yet</p>
              <h3 class="ar-prompt__title" id="prompt-get-started-title">Get started with WayneUI</h3>
              <p class="ar-prompt__desc">Finds which of the four paths the app is on, installs WayneUI the way that path says, and renders one page in the shell. It won't touch your existing styles.</p>
            </div>
          </header>
          <pre class="ar-prompt__text"><code>You are a coding agent helping a Wayne State University developer start using WayneUI, the Wayne State design system, in an existing application. The job is to install it and prove it renders, nothing more.

Read first:
- https://wayneui.apps.wayne.edu/llms.txt, the index of WayneUI's pages, each one as Markdown. Fetch the pages you need; do not work from memory.
- ADVISOR, the stack's MCP server, if it is connected: use it for the stack's rules and docs. If it is not connected, say so and work from the pages. How to add it: https://advisor.apps.wayne.edu/llms.txt
- The app's layout and one existing page, to see which of WayneUI's four consumer paths it is on: static HTML, raw PHP, Laravel with Blade, or Laravel with Inertia and Vue.

Task:
1. Say which path the app is on and why. If it could be two, ask me.
2. Install WayneUI the way that path says. For Laravel with Blade that is `composer require waynestate/wayne-ui` and then `php artisan wayne-ui:install`. For Vue it is `pnpm add @waynestate/wayne-ui-vue @waynestate/wayne-ui-css`. For static HTML and raw PHP, follow the guide on the page for that path.
3. Render one new page in WayneUI's page shell, using its components, so I can see it working.
4. Run the app's own checks, and report every line that is not a pass.

Constraints:
- Do not copy WayneUI's views or stylesheet into the app. Use the package or the hosted stylesheet.
- Do not restyle or remove anything that is already there. Add one page.
- Ask me before you guess, and before you add a Composer or npm package other than WayneUI.

Output: the path you chose, what you ran and what it said, the files you changed, then your questions.</code></pre>
        </section>

        <section class="ar-prompt" id="prompt-add-page" aria-labelledby="prompt-add-page-title" data-ar-prompt>
          <header class="ar-prompt__head">
            <span class="ar-prompt__glyph" aria-hidden="true">&gt;_</span>
            <div>
              <p class="ar-prompt__kicker">Ticket U-2 · Any consumer path</p>
              <h3 class="ar-prompt__title" id="prompt-add-page-title">Add a WayneUI page to my app</h3>
              <p class="ar-prompt__desc">Adds one page to an existing app using WayneUI's components, then runs the app's own checks. It won't restyle anything you did not ask about.</p>
            </div>
          </header>
          <pre class="ar-prompt__text"><code>You are a coding agent adding one page to an existing Wayne State University application, using WayneUI, the Wayne State design system.

Read first:
- https://wayneui.apps.wayne.edu/llms.txt, the index of WayneUI's pages, each one as Markdown. Fetch the pages you need; do not work from memory.
- ADVISOR, the stack's MCP server, if it is connected: use it for the stack's rules and docs. If it is not connected, say so and work from the pages.
- The app's existing layout and one existing page, to see which of WayneUI's four consumer paths it is on: static HTML, raw PHP, Laravel with Blade, or Laravel with Inertia and Vue.

Task:
1. If I have not said what the page is for, its URL and who may see it, ask.
2. Build the page on the path the app is already on, using WayneUI's components and its page shell. Do not hand-write styles, and do not use a color or a size that is not a WayneUI token.
3. Use the same markup the other paths emit: WayneUI's static templates are the contract.
4. Run the app's own checks, and report every line that is not a pass.

Constraints:
- Do not copy WayneUI's views or stylesheet into the app. Use the package or the hosted stylesheet.
- Keep the page accessible: every control has a name, nothing relies on color alone, and the page works at 320 pixels wide and in the dark theme.
- Ask me before you guess, and before you add a Composer or npm package.

Output: the files you changed, the result of the checks, then your questions.</code></pre>
        </section>
      </div>
      <p class="agents__more" data-reveal>Also for agents: <a class="front__link" href="/index.md" type="text/markdown">this page as Markdown</a>, <a class="front__link" href="/llms.txt">llms.txt</a> and <a class="front__link" href="/llms-full.txt">everything in one file</a>.</p>
    </div>
  </section>

    </div>
  </SiteShell>
</template>
