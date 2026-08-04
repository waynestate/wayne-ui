<script setup>
/**
 * One labelled group of sidebar links.
 *
 * The heading is a real element referenced by `aria-labelledby` on the list,
 * rather than an `aria-label` string. That way the group's name is on screen as
 * well as in the accessibility tree: a sighted screen-magnifier user gets the
 * same grouping everyone else does.
 *
 * `linkAs` exists so an Inertia or Vue Router application can pass its own link
 * component and keep client-side navigation, without this file taking a
 * dependency on either router.
 */
import Icon from './Icon.vue'
import { useId } from 'vue'

defineProps({
  heading: { type: String, default: '' },
  /**
   * `[{ label, href, icon, current, children }]`. `children` renders one level
   * of nesting; deeper trees belong in the page, not in the chrome.
   */
  items: { type: Array, default: () => [] },
  /** e.g. Inertia's `Link` or RouterLink. Receives `href`/`to` as `href`. */
  linkAs: { type: [String, Object, Function], default: 'a' },
})

const headingId = useId()
</script>

<template>
  <div>
    <p v-if="heading" class="wsu-sidebar__heading" :id="headingId">{{ heading }}</p>

    <ul class="wsu-sidebar__list" :aria-labelledby="heading ? headingId : undefined">
      <li v-for="item in items" :key="item.href + item.label">
        <!--
          aria-current is what the stylesheet keys off, so the highlighted link
          and the announced current page are the same fact rather than two that
          can drift apart.
        -->
        <component
          :is="linkAs"
          class="wsu-sidebar__link"
          :href="item.href"
          :aria-current="item.current ? 'page' : undefined"
        >
          <Icon v-if="item.icon" :name="item.icon" />
          {{ item.label }}
        </component>

        <ul v-if="item.children?.length" class="wsu-sidebar__sublist">
          <li v-for="child in item.children" :key="child.href + child.label">
            <component
              :is="linkAs"
              class="wsu-sidebar__link"
              :href="child.href"
              :aria-current="child.current ? 'page' : undefined"
            >
              <Icon v-if="child.icon" :name="child.icon" />
              {{ child.label }}
            </component>
          </li>
        </ul>
      </li>
    </ul>
  </div>
</template>
