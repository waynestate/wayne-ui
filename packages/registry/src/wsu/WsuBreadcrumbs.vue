<script setup>
/**
 * The breadcrumb trail.
 *
 * Copied into your project for one reason: where the trail comes from is an
 * application decision. A record page usually knows its own name before the
 * router does, so the trail is passed in here, and this is the file to edit if
 * you would rather derive it from `route.matched` and a `meta.crumb` field.
 *
 * Two accessibility details belong to the component and are not yours to
 * reimplement: the last crumb is a `<span aria-current="page">` rather than a
 * link to the page you are already on, and the separators are `aria-hidden`
 * icons instead of "/" characters. WayneUI 1.x put the slash in the markup as
 * text, so every crumb was read out as "Home slash Registration slash Select
 * courses".
 */
import { Breadcrumbs } from '@waynestate/wayne-ui-vue'

defineProps({
  /** `[{ label, href }]`, root first. The last entry is the current page. */
  items: { type: Array, default: () => [] },
  /** Pass `RouterLink` to keep client-side navigation. */
  linkAs: { type: [String, Object, Function], default: 'a' },
  label: { type: String, default: 'Breadcrumb' },
})
</script>

<template>
  <Breadcrumbs :items="items" :link-as="linkAs" :label="label" />
</template>
