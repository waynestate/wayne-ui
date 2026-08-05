<script setup>
/**
 * The internal application footer.
 *
 * The pairing is deliberate and stated in chrome.css:
 *
 *   internal application  ->  WsuAppBar + WsuFooter
 *   publicly accessible   ->  the official @waynestate header and footer
 *
 * A public site needs the contact, accessibility and non-discrimination
 * information the university publishes. An internal tool needs a route back to
 * the help desk and a copyright line, which is what the defaults below are.
 * Edit the links; they are the one part of the footer that is per-application.
 */
import { Footer } from '@waynestate/wayne-ui-vue'

defineProps({
  /** Warrior Strong, or your unit's lockup. */
  mark: { type: String, default: '/assets/wayne-ui/marks/warrior-strong.svg' },
  markAlt: { type: String, default: 'Warrior Strong' },
  /** `[{ label, href }]`. */
  links: {
    type: Array,
    default: () => [
      { label: 'wayne.edu', href: 'https://wayne.edu/' },
      { label: 'Help Desk', href: 'https://tech.wayne.edu/' },
      { label: 'Accessibility', href: 'https://wayne.edu/accessibility/' },
      { label: 'Privacy and University Policies', href: 'https://wayne.edu/policies' },
    ],
  },
  /** Falls back to a copyright line for the current year. */
  meta: { type: String, default: '' },
})
</script>

<template>
  <Footer :mark="mark" :mark-alt="markAlt" :links="links" :meta="meta" />
</template>
