<script setup>
/**
 * The real wayne.edu masthead, re-exported rather than rebuilt.
 *
 * This renders @waynestate/wsuheader's own Header.vue, the same component
 * wayne.edu uses, consumed as a dependency so it cannot silently go stale the
 * way WayneUI 1.x's hand-pasted 2017 snapshot of the header did. The wordmark,
 * the Warrior Strong lockup and the university search are the university's to
 * change, and nothing here alters them.
 *
 * Its styles come from @waynestate/wayne-ui-css/official, which vendors
 * header.css verbatim. The build strips the SFC's own `<style scoped>` block:
 * scoped CSS compiles to a [data-v-*] selector, which would style the masthead
 * only when it came from this component and leave the identical markup in the
 * Blade and static paths unstyled.
 *
 * WayneUI's base layer deliberately exempts `.wsuheader *` from the 44px
 * target-size rule. Their controls are already conformant, and stretching the
 * 35x30 search submit to 44x44 distorts its glyph: a reset that reaches into
 * someone else's component is a bug whichever direction it travels.
 *
 * Do not wrap this in a <header>. AppBar, which sits directly below it on
 * every public page, already is one, and a page may only have one banner
 * landmark. WsuHeader's own markup is a div with no landmark of its own, so
 * its login link and site search sit outside any landmark, which is the one
 * exclusion the accessibility suite's advisory best-practice pass names for
 * this dependency.
 */
import WsuHeader from '@waynestate/wsuheader/src/Header.vue'
</script>

<template>
  <WsuHeader />
</template>
