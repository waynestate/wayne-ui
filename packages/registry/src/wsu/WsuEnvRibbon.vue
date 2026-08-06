<script setup>
/**
 * Non-production banner.
 *
 * WayneUI 1.x signaled this by recoloring the whole navigation bar maroon,
 * which is information by color alone (1.4.1). Here the color stays as the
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
  /**
   * Either a list of environment names considered live, or a plain boolean.
   *
   * The boolean form exists because `HandleWayneUi::environment()` shares
   * exactly that. This wrapper declared `Array` alone until 2.0.5, one release
   * after the component it forwards to accepted both, so a shadcn consumer
   * binding Laravel's shared props got a prop type warning from the wrapper
   * about a value the component underneath handles correctly.
   *
   * That is the same defect the component's own fix was written about: two
   * halves of one system disagreeing about the type of a prop they share by
   * name, with nothing comparing them. This half was missed because the fix
   * changed the component and nothing rebuilt or rechecked the wrapper.
   */
  production: { type: [Array, Boolean], default: () => ['production', 'prod'] },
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
