<script setup>
/**
 * The root.
 *
 * Each route renders its own chrome, because the two WayneUI templates are
 * different chrome. The internal one has a compact bar and WayneUI's own
 * footer, the publicly accessible one has the official wayne.edu masthead and
 * footer. Hoisting a single shell up here would force one of them to pretend to
 * be the other.
 *
 * `:key` on RouterView remounts the page on navigation. That is what makes
 * AppShell wire the drawer and the theme toggle for the markup it has just put
 * in the document (see useChromeRuntime), and it is also what lets the two
 * templates swap cleanly rather than diffing into each other.
 */
import { RouterView } from 'vue-router'
</script>

<template>
  <RouterView v-slot="{ Component, route }">
    <component :is="Component" :key="route.path" />
  </RouterView>
</template>
