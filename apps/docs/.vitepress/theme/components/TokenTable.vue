<script setup>
/**
 * Every token in a group, straight out of packages/tokens/dist/tokens.json.
 *
 * The swatch is decoration. The hex value sits next to it as text, because a
 * colour square is not information anyone can read out, copy, or see in a
 * printout.
 */
import { data } from '../../data/tokens.data.mjs'

defineProps({
  /** Group id from tokens.data.mjs. */
  group: { type: String, required: true },
})

const groups = Object.fromEntries(data.groups.map((g) => [g.id, g]))
</script>

<template>
  <div v-if="groups[group]">
    <p>{{ groups[group].lede }}</p>

    <div class="wsu-scroll" tabindex="0">
      <table class="wsu-token-table">
        <caption>
          {{ groups[group].title }}: {{ groups[group].count }} tokens, generated from
          packages/tokens/dist/tokens.json
        </caption>
        <thead>
          <tr>
            <th scope="col">CSS custom property</th>
            <th scope="col">Value</th>
            <th scope="col">Token</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="token in groups[group].tokens" :key="token.key">
            <th scope="row"><code>{{ token.css }}</code></th>
            <td>
              <span class="wsu-value">
                <span
                  v-if="token.swatch"
                  class="wsu-swatch"
                  :style="{ background: token.swatch }"
                  aria-hidden="true"
                />
                <code>{{ token.value }}</code>
              </span>
            </td>
            <td>
              <code class="wsu-key">{{ token.key }}</code>
              <span v-if="token.reference" class="wsu-ref">points at {{ token.reference }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.wsu-scroll {
  overflow-x: auto;
}

.wsu-token-table {
  width: 100%;
  display: table;
}

.wsu-token-table caption {
  caption-side: top;
  text-align: left;
  padding-bottom: 8px;
  font-size: 13px;
  color: var(--wsu-docs-text-muted);
}

.wsu-value {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}

.wsu-swatch {
  display: inline-block;
  inline-size: 20px;
  block-size: 20px;
  border-radius: 4px;
  /* A dark swatch on a dark background and a white swatch on white both need an
     edge, or the reader cannot tell where the colour stops. */
  box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.25), 0 0 0 1px rgb(255 255 255 / 0.35);
  flex: none;
}

.wsu-key {
  font-size: 12px;
}

.wsu-ref {
  display: block;
  font-size: 12px;
  color: var(--wsu-docs-text-muted);
}
</style>
