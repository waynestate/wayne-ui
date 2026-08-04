<script setup>
/**
 * The counts at the top of the Tokens page.
 *
 * Written out rather than typed into the markdown, so the numbers are the ones
 * in the manifest on the day the site was built.
 */
import { data } from '../../data/tokens.data.mjs'

// The light and dark tokens share a CSS property name, so listing the property
// alone prints every entry twice with nothing to tell the two apart.
const label = (token) => token.key.replace(/^semantic\./, '')
</script>

<template>
  <dl class="wsu-summary">
    <div>
      <dt>Tokens</dt>
      <dd>{{ data.counts.tokens }}</dd>
    </div>
    <div>
      <dt>Colours</dt>
      <dd>{{ data.counts.colors }}</dd>
    </div>
    <div>
      <dt>Declared contrast pairings</dt>
      <dd>{{ data.counts.pairs }}</dd>
    </div>
    <div>
      <dt>Held to AAA</dt>
      <dd>{{ data.counts.aaa }}</dd>
    </div>
  </dl>

  <p v-if="data.counts.undeclared">
    {{ data.counts.undeclared }} semantic colour tokens carry no contrast declaration:
    <template v-for="(token, index) in data.undeclared" :key="token.key">
      <code>{{ label(token) }}</code><span v-if="index < data.undeclared.length - 1">, </span>
    </template>. These are surfaces and fills that never sit behind text on their own. Anything that
    does needs a declaration, because a pairing with no declaration is a pairing the gate cannot
    see.
  </p>
  <p v-else>Every semantic colour token appears in at least one declared pairing.</p>
</template>

<style scoped>
.wsu-summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
  gap: 12px;
  margin: 20px 0;
  padding: 0;
}

.wsu-summary > div {
  padding: 12px 14px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
}

.wsu-summary dt {
  font-size: 13px;
  color: var(--vp-c-text-2);
}

.wsu-summary dd {
  margin: 2px 0 0;
  font-size: 28px;
  font-weight: 700;
  line-height: 1.2;
}
</style>
