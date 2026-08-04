<script setup>
/**
 * One component page, assembled from .vitepress/data/components.mjs.
 *
 * Headings carry ids because VitePress builds its outline by scanning the
 * rendered document, so a heading without one is a heading the reader cannot
 * jump to.
 */
import { computed } from 'vue'
import { withBase } from 'vitepress'

import { data } from '../../data/components.data.mjs'
import CodeTabs from './CodeTabs.vue'
import Preview from './Preview.vue'

const props = defineProps({
  slug: { type: String, required: true },
})

const page = computed(() => data.bySlug[props.slug])
</script>

<template>
  <div v-if="page">
    <p class="wsu-lede">{{ page.summary }}</p>

    <Preview :html="page.preview" :title="page.title" />

    <h2 id="code">Code</h2>
    <p>
      The three render the same class names, the same ARIA and the same data attributes. That is
      checked when this site builds: a class in any of these samples that neither the markup
      contract nor the shipped stylesheet defines fails the build.
    </p>

    <CodeTabs :panels="page.highlighted" :label="`${page.title} markup`" />

    <template v-if="page.notes?.length">
      <h2 id="why">Why it works this way</h2>
      <ul class="wsu-notes">
        <li v-for="(note, index) in page.notes" :key="index">{{ note }}</li>
      </ul>
    </template>

    <template v-if="page.a11y?.length">
      <h2 id="accessibility">Accessibility</h2>
      <ul>
        <li v-for="(item, index) in page.a11y" :key="index">{{ item }}</li>
      </ul>
      <p>
        Success criteria in brackets refer to
        <a href="https://www.w3.org/TR/WCAG22/">WCAG 2.2</a>. Every one of them is checked by
        axe-core in both themes at three viewport widths before this page can be published. See
        <!-- withBase: /accessibility is a page of the showcase site as well as of
             this one, so an unprefixed link here goes somewhere plausible and
             wrong rather than 404ing. -->
        <a :href="withBase('/accessibility')">Accessibility</a> for what the gates are.
      </p>
    </template>

    <template v-if="page.props?.blade?.length || page.props?.vue?.length">
      <h2 id="props">Props</h2>

      <template v-if="page.props.blade?.length">
        <h3 id="props-blade">Blade</h3>
        <!-- The scroller is what keeps a wide table from pushing the page
             sideways at 320px, and tabindex is what lets a keyboard user reach
             the part that scrolled off (1.4.10, 2.1.1). -->
        <div class="vp-table-scroll" tabindex="0">
          <table>
            <thead>
              <tr>
                <th scope="col">Attribute</th>
                <th scope="col">Default</th>
                <th scope="col">What it does</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in page.props.blade" :key="row[0]">
                <th scope="row"><code>{{ row[0] }}</code></th>
                <td><code>{{ row[1] }}</code></td>
                <td>{{ row[2] }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>

      <template v-if="page.props.vue?.length">
        <h3 id="props-vue">Vue</h3>
        <div class="vp-table-scroll" tabindex="0">
          <table>
            <thead>
              <tr>
                <th scope="col">Prop</th>
                <th scope="col">Type and default</th>
                <th scope="col">What it does</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in page.props.vue" :key="row[0]">
                <th scope="row"><code>{{ row[0] }}</code></th>
                <td><code>{{ row[1] }}</code></td>
                <td>{{ row[2] }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </template>

    <template v-if="page.recorded.length">
      <h2 id="contract">In the markup contract</h2>
      <p>
        <code>contract/markup-contract.json</code> is extracted from the two static templates and
        every package tests against it. This is what it records for
        <code>.{{ page.contract }}</code>.
      </p>
      <div class="vp-table-scroll" tabindex="0">
      <table>
        <thead>
          <tr>
            <th scope="col">Template</th>
            <th scope="col">Elements</th>
            <th scope="col">Accessibility attributes</th>
            <th scope="col">Uses</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in page.recorded" :key="row.template">
            <th scope="row">
              {{ row.template }}
              <span class="wsu-muted">{{ row.source }}</span>
            </th>
            <td>
              <code v-for="tag in row.tags" :key="tag" class="wsu-chip">{{ tag }}</code>
            </td>
            <td>
              <template v-if="row.a11y.length">
                <code v-for="attr in row.a11y" :key="attr" class="wsu-chip">{{ attr }}</code>
              </template>
              <span v-else class="wsu-muted">none recorded</span>
            </td>
            <td>{{ row.count }}</td>
          </tr>
        </tbody>
      </table>
      </div>
    </template>
  </div>

  <p v-else>
    No component is registered under <code>{{ slug }}</code>.
  </p>
</template>

<style scoped>
.wsu-lede {
  font-size: 17px;
  line-height: 1.7;
  color: var(--vp-c-text-2);
}

.wsu-notes li {
  margin-bottom: 10px;
}

.wsu-muted {
  display: block;
  font-size: 12px;
  font-weight: 400;
  color: var(--wsu-docs-text-muted);
}

.wsu-chip {
  display: inline-block;
  margin: 0 4px 4px 0;
  font-size: 12px;
}
</style>
