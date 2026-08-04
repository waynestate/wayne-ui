<script setup>
/**
 * Non-production banner.
 *
 * WayneUI 1.x signalled this by recolouring the whole navigation bar maroon,
 * which is information by colour alone (1.4.1). Here the colour stays as the
 * familiar cue but the strip says what it means in words, and `role="status"`
 * announces it politely once rather than interrupting whatever the screen
 * reader was reading to shout about the deployment environment.
 *
 * Wired to `import.meta.env.MODE` here because that is what a Vite application
 * has. A Laravel + Inertia application should pass the shared `APP_ENV` value
 * instead. That is the edit this file exists for. It renders nothing in
 * production, so a layout can include it unconditionally.
 */
import { EnvRibbon } from '@waynestate/wayne-ui-vue'

defineProps({
  environment: { type: String, default: () => import.meta.env.MODE },
  /** Overrides the generated wording. */
  label: { type: String, default: '' },
  /** Environments considered live. Anything not listed shows the ribbon. */
  production: { type: Array, default: () => ['production', 'prod'] },
})
</script>

<template>
  <EnvRibbon :environment="environment" :label="label" :production="production">
    <!--
      Forwarded only when there is something to forward. An unconditional
      `<slot />` passes a slot function whatever the caller did, which would
      replace the ribbon's own generated wording with nothing.
    -->
    <slot v-if="$slots.default" />
  </EnvRibbon>
</template>
