<script setup>
/**
 * The official wayne.edu footer, the required pair for OfficialHeader.
 *
 * Same arrangement as OfficialHeader: @waynestate/wsufooter's own Footer.vue,
 * unmodified, with its scoped styles stripped at build time so the vendored
 * footer.css in @waynestate/wayne-ui-css/official is the single source of
 * its appearance.
 *
 * A public page with official branding at the top and nothing at the bottom is
 * missing the privacy and policy links the university is expected to publish,
 * so these two ship together.
 *
 * Footer.vue itself renders a div with no landmark, because it is a dependency
 * and is never edited. The <footer> here wraps it without touching anything
 * inside it, and is what gives the page its one contentinfo landmark.
 */
import WsuFooter from '@waynestate/wsufooter/src/Footer.vue'
</script>

<template>
  <footer>
    <WsuFooter />
  </footer>
</template>
