<script setup>
/**
 * Declared minimum against measured ratio, for every pairing in the manifest.
 *
 * The ratios are computed at build time by the same module the token test suite
 * uses, so this table and the gate cannot disagree. If a pairing ever measures
 * below its own declaration the data loader throws and there is no page to
 * publish.
 *
 * The sample cell shows the two colours as they actually combine. It is there so
 * a reader can see the pairing, not so they can judge it: the number beside it
 * is the judgement.
 */
import { computed, ref } from 'vue'

import { data } from '../../data/tokens.data.mjs'

const props = defineProps({
  /** 'light' or 'dark'. */
  theme: { type: String, required: true },
})

const showAll = ref(false)

const pairs = computed(() => data.pairs.filter((pair) => pair.theme === props.theme))

// Reading 33 rows to find the one sitting closest to its limit is not a job for
// a person. Sorted by headroom, tightest first, with the rest behind a toggle.
const sorted = computed(() => [...pairs.value].sort((a, b) => a.headroom - b.headroom))
const visible = computed(() => (showAll.value ? sorted.value : sorted.value.slice(0, 8)))

const short = (key) => key.replace(/^semantic\.(light|dark)\./, '')
</script>

<template>
  <div>
    <div class="wsu-scroll" tabindex="0">
      <table>
        <caption>
          {{ pairs.length }} declared pairings in the {{ theme }} theme, sorted by how close each
          one sits to its own minimum
        </caption>
        <thead>
          <tr>
            <th scope="col">Pairing</th>
            <th scope="col">Sample</th>
            <th scope="col">Measured</th>
            <th scope="col">Declared minimum</th>
            <th scope="col">Result</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="pair in visible" :key="`${pair.foreground.key}|${pair.background.key}`">
            <th scope="row">
              <code>{{ short(pair.foreground.key) }}</code>
              <span class="wsu-on">on</span>
              <code>{{ short(pair.background.key) }}</code>
              <span v-if="pair.note" class="wsu-note">{{ pair.note }}</span>
            </th>
            <td>
              <span
                class="wsu-sample"
                :style="{ background: pair.background.value, color: pair.foreground.value }"
                aria-hidden="true"
              >Warrior</span>
              <span class="wsu-hexes">
                <code>{{ pair.foreground.value }}</code> on <code>{{ pair.background.value }}</code>
              </span>
            </td>
            <td><strong>{{ pair.measured.toFixed(2) }}:1</strong></td>
            <td>
              {{ pair.min }}:1
              <span class="wsu-note">{{ pair.requirement }}</span>
            </td>
            <td>
              <!-- The word carries the result. The tick is decoration and the
                   colour is a third cue, never the only one. -->
              <span class="wsu-result">
                <span aria-hidden="true">{{ pair.passes ? '✓' : '✗' }}</span>
                {{ pair.passes ? 'Meets' : 'Fails' }}
                <span class="wsu-note">{{ pair.headroom.toFixed(2) }} to spare</span>
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <p v-if="sorted.length > 8">
      <button type="button" class="wsu-more" @click="showAll = !showAll">
        {{ showAll ? 'Show only the eight tightest' : `Show all ${sorted.length} pairings` }}
      </button>
    </p>
  </div>
</template>

<style scoped>
.wsu-scroll {
  overflow-x: auto;
}

/* Five columns of numbers and identifiers. At the default table size the result
   column falls off the end of a 1440px page, which is the one column a reader
   is looking for. */
table {
  font-size: 14px;
}

th,
td {
  padding: 8px 10px;
}

caption {
  caption-side: top;
  text-align: left;
  padding-bottom: 8px;
  font-size: 13px;
  color: var(--wsu-docs-text-muted);
}

.wsu-on {
  padding: 0 4px;
  color: var(--wsu-docs-text-muted);
}

.wsu-note {
  display: block;
  font-size: 12px;
  font-weight: 400;
  color: var(--wsu-docs-text-muted);
}

.wsu-sample {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 13px;
  font-weight: 600;
  box-shadow: 0 0 0 1px var(--vp-c-divider);
}

.wsu-hexes {
  display: block;
  margin-top: 4px;
  font-size: 12px;
  white-space: nowrap;
  color: var(--wsu-docs-text-muted);
}

.wsu-result {
  white-space: nowrap;
}

.wsu-more {
  min-height: 36px;
  padding: 6px 14px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  font-size: 14px;
  cursor: pointer;
}

.wsu-more:hover {
  border-color: var(--vp-c-brand-1);
}
</style>
