<script setup>
/**
 * Sidebar links, one heading's worth or several.
 *
 * The heading is a real element referenced by `aria-labelledby` on the list,
 * rather than an `aria-label` string. That way the group's name is on screen as
 * well as in the accessibility tree: a sighted screen-magnifier user gets the
 * same grouping everyone else does.
 *
 * `linkAs` exists so an Inertia or Vue Router application can pass its own link
 * component and keep client-side navigation, without this file taking a
 * dependency on either router.
 *
 * WHY `items` accepts two shapes
 * ---------------------------------------------------------------------------
 * A page author who wants one heading calls this component once, with the
 * `heading` prop and a flat `items` list; the contract fixtures and this
 * component's own tests do exactly that, one `<SidebarNav>` per section.
 * `HandleWayneUi`, though, hands an Inertia layout the *whole* sidebar in one
 * prop, `wayneUi.nav.sidebar`, and `config('wayne-ui.sidebar.items')` documents
 * that value as optionally a list of `{ heading, items }` groups, exactly what
 * `wsu::sidebar-nav` accepts on the Blade path. The Inertia guide's own layout
 * renders that whole prop through a single `<SidebarNav :items="...">`, not a
 * loop, so this component has to recognize a list of groups on sight the same
 * way the Blade partial does: by asking whether any entry carries a `heading`,
 * not by a separate prop the caller would have to set correctly.
 *
 * `children` is accepted for one level of nesting, and so is `items`, config's
 * own name for the same thing, so a nested entry within `wayneUi.nav.sidebar`
 * does not need translating by hand either.
 */
import Icon from './Icon.vue'
import { computed, useId } from 'vue'

const props = defineProps({
  heading: { type: String, default: '' },
  /**
   * `[{ label, href, icon, current, children }]` for one heading, or
   * `[{ heading, items }]` for several. Mixing the two is not supported: a
   * list counts as grouped the moment any entry carries a `heading`.
   */
  items: { type: Array, default: () => [] },
  /** e.g. Inertia's `Link` or RouterLink. Receives `href`/`to` as `href`. */
  linkAs: { type: [String, Object, Function], default: 'a' },
})

const uid = useId()

const isGrouped = computed(() =>
  props.items.some((item) => typeof item?.heading === 'string' && item.heading !== ''),
)

/** `[{ heading, items }]`, always, so the template has one shape to render. */
const groups = computed(() => {
  if (isGrouped.value) {
    return props.items
      .filter(Boolean)
      .map((group) => ({ heading: group.heading ?? '', items: group.items ?? [] }))
  }

  return [{ heading: props.heading, items: props.items }]
})

const groupHeadingId = (index) => `${uid}-group-${index}`

/** One level of nesting, under either name. */
const childrenOf = (item) => item.children ?? item.items ?? []
</script>

<template>
  <template v-for="(group, groupIndex) in groups" :key="group.heading || groupIndex">
    <div>
      <p v-if="group.heading" class="wsu-sidebar__heading" :id="groupHeadingId(groupIndex)">
        {{ group.heading }}
      </p>

      <ul
        class="wsu-sidebar__list"
        :aria-labelledby="group.heading ? groupHeadingId(groupIndex) : undefined"
      >
        <li v-for="item in group.items" :key="item.href + item.label">
          <!--
            aria-current is what the stylesheet keys off, so the highlighted
            link and the announced current page are the same fact rather than
            two that can drift apart.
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

          <ul v-if="childrenOf(item).length" class="wsu-sidebar__sublist">
            <li v-for="child in childrenOf(item)" :key="child.href + child.label">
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
</template>
