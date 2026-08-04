<script setup>
/**
 * The components landing page. Built from the same list the sidebar is, so a
 * component cannot exist in one and not the other.
 */
import { withBase } from 'vitepress'

import { data } from '../../data/components.data.mjs'
</script>

<template>
  <div>
    <section v-for="group in data.groups" :key="group.id">
      <h2 :id="group.id">{{ group.title }}</h2>
      <p>{{ group.lede }}</p>

      <ul class="wsu-cards">
        <li v-for="item in group.items" :key="item.slug">
          <!--
            withBase, because this is an anchor written by hand rather than a
            link VitePress generated, and the site is served from a
            subdirectory. Without it the link leaves the documentation and lands
            on the showcase site's component gallery, which is a real page and
            therefore does not 404 to tell you.
          -->
          <a :href="withBase(`/components/${item.slug}`)">
            <span class="wsu-cards__title">{{ item.title }}</span>
            <span class="wsu-cards__summary">{{ item.summary }}</span>
          </a>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.wsu-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
  gap: 12px;
  padding: 0;
  margin: 16px 0 32px;
  list-style: none;
}

.wsu-cards li {
  margin: 0;
}

.wsu-cards a {
  display: block;
  height: 100%;
  padding: 14px 16px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
  color: inherit;
  font-weight: 400;
  text-decoration: none;
}

.wsu-cards a:hover {
  border-color: var(--vp-c-brand-1);
}

.wsu-cards__title {
  display: block;
  font-weight: 600;
  color: var(--vp-c-brand-1);
}

.wsu-cards__summary {
  display: block;
  margin-top: 4px;
  font-size: 14px;
  line-height: 1.55;
  color: var(--vp-c-text-2);
}
</style>
