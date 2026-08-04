<script setup>
/**
 * The application footer, the internal counterpart to UniversityFooter.
 *
 * The pairing is deliberate and stated in chrome.css:
 *
 *   internal application  ->  AppBar   + Footer
 *   publicly accessible   ->  Masthead + UniversityFooter  (or the official pair)
 *
 * A public site needs the contact, accessibility and non-discrimination
 * information the university publishes; an internal tool needs a link back to
 * the help desk and a copyright line. WayneUI 1.x shipped only the header half
 * of that idea and left the footer as a Warrior Strong image plus a credit link
 * to itself.
 */
defineProps({
  /** Warrior Strong or a unit lockup. */
  mark: { type: String, default: '' },
  markAlt: { type: String, default: 'Warrior Strong' },
  /** `[{ label, href }]`. */
  links: { type: Array, default: () => [] },
  /** Falls back to a copyright line for the current year. */
  meta: { type: String, default: '' },
})

const year = new Date().getFullYear()
</script>

<template>
  <footer class="wsu-footer">
    <div class="wsu-footer__inner">
      <div v-if="mark || $slots.mark" class="wsu-footer__mark">
        <slot name="mark">
          <img :src="mark" :alt="markAlt" />
        </slot>
      </div>

      <ul v-if="links.length" class="wsu-footer__links">
        <li v-for="link in links" :key="link.href + link.label">
          <a :href="link.href">{{ link.label }}</a>
        </li>
      </ul>

      <p class="wsu-footer__meta">
        <slot name="meta">{{ meta || `© ${year} Wayne State University` }}</slot>
      </p>
    </div>
  </footer>
</template>
