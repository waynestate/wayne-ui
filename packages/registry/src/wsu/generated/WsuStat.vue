<script setup>
/**
 * Generated from apps/site/src/gallery/examples.mjs by packages/registry/build.mjs.
 *
 * Stat lives in @waynestate/wayne-ui-vue and is not copied here: this file
 * forwards every prop, attribute and slot to it, unchanged. Installing it from
 * the registry buys nothing that `import { Stat } from '@waynestate/wayne-ui-vue'`
 * does not already give a project that has installed wsu-theme; it exists so
 * the registry covers every WayneUI component the way it covers the chrome
 * (ADR-0002), rather than the chrome plus whatever somebody remembered to add.
 *
 * Do not hand edit. `pnpm --filter @waynestate/wayne-ui-registry build`
 * overwrites this file from the gallery entry every time it runs.
 */
import { Stat } from '@waynestate/wayne-ui-vue'
</script>

<template>
  <Stat v-bind="$attrs">
    <template v-for="(_, slot) in $slots" #[slot]="scope">
      <slot :name="slot" v-bind="scope ?? {}" />
    </template>
  </Stat>
</template>
