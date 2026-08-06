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
 *
 * `#mark` and `#meta` are forwarded to the real Footer, only when you pass
 * them: an inline SVG lockup instead of the `mark` prop's `<img>`, or richer
 * meta content than a plain string. Leave them out and the `mark`/`meta` props
 * above still work exactly as documented.
 */
import { Footer } from '@waynestate/wayne-ui-vue'

defineProps({
  /**
   * `true` (default) shows the standard Warrior Strong mark. `false` hides it.
   * A URL overrides it with your unit's own lockup.
   *
   * Do not pass the standard mark's own URL here to get the standard mark. This
   * defaulted to '/assets/wayne-ui/marks/warrior-strong.svg' until 2.0.5, and a
   * string makes Footer render a literal <img> pinned to that one file, while
   * `true` renders a role="img" element whose background swaps with the theme.
   * Every consumer taking the default therefore got a light-theme mark that
   * stayed light on a dark footer: measured at 2.05:1 against a required 4.5:1.
   */
  mark: { type: [Boolean, String], default: true },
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
  <Footer :mark="mark" :mark-alt="markAlt" :links="links" :meta="meta">
    <template v-if="$slots.mark" #mark>
      <slot name="mark" />
    </template>

    <template v-if="$slots.meta" #meta>
      <slot name="meta" />
    </template>
  </Footer>
</template>
