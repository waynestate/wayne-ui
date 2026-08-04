<script setup>
/**
 * One component, three consumer paths, three tabs.
 *
 * The tab set is WayneUI's own Tabs component rather than something written
 * here, so the keyboard contract on this page is the one the design system
 * ships: a roving tabindex, Left and Right to move, Home and End to the ends.
 * If that were wrong it would be wrong here first.
 */
import { computed, ref } from 'vue'
import { Tabs } from '@waynestate/wayne-ui-vue'

import CodeBlock from './CodeBlock.vue'

const props = defineProps({
  /** { html, blade, vue } as highlighted markup. */
  highlighted: { type: Object, required: true },
  /** { html, blade, vue } as plain text, for the clipboard. */
  source: { type: Object, required: true },
  /** Said out loud when the Blade path differs or is absent. */
  bladeNote: { type: String, default: '' },
  /** Names the tab list. */
  label: { type: String, default: 'Markup' },
})

/**
 * A path with no equivalent gets no tab.
 *
 * An empty tab is worse than a missing one: it looks like the sample failed
 * to load rather than like the path does not have this component. The reason
 * is printed under the tabs instead.
 */
const tabs = computed(() =>
  [
    { id: 'html', label: 'HTML' },
    props.source.blade ? { id: 'blade', label: 'Blade' } : null,
    { id: 'vue', label: 'Vue' },
  ].filter(Boolean),
)

const active = ref('html')
</script>

<template>
  <div>
    <Tabs v-model="active" :tabs="tabs" :label="label">
      <template #html>
        <CodeBlock :html="highlighted.html" :source="source.html" label="HTML" />
      </template>
      <template v-if="source.blade" #blade>
        <CodeBlock :html="highlighted.blade" :source="source.blade" label="Blade" />
      </template>
      <template #vue>
        <CodeBlock :html="highlighted.vue" :source="source.vue" label="Vue" />
      </template>
    </Tabs>

    <!--
      Static prose, so not an Alert. Alert derives role="status" from its
      variant and there is no value of its role prop that produces none, so
      using it here would put a permanent live region on the page for a
      sentence that never changes.
    -->
    <p v-if="bladeNote" class="site-callout">{{ bladeNote }}</p>
  </div>
</template>
