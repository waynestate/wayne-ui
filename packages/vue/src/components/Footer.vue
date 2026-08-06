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
 *
 * The mark defaults to on, matching the Blade component's own default, so the
 * documented usage (no `mark` prop at all) renders the same standard lockup
 * every other path shows rather than nothing. `.wsu-footer__mark` already
 * carries the themed background image (two SVG files, light and dark, in
 * chrome.css) for that default case, the same element apps/examples/static-html
 * gives `role="img" aria-label` for, so this does the same rather than
 * inventing a second mechanism. A string instead supplies a caller's own unit
 * lockup, which needs a real `<img>` and its own `alt`, since there is no fixed
 * pair of theme-aware files to key a background image off for an arbitrary URL.
 */
import { computed } from 'vue'

const props = defineProps({
  /** `true` (default) shows the Warrior Strong mark. `false` hides it. A URL overrides it with a unit lockup. */
  mark: { type: [Boolean, String], default: true },
  markAlt: { type: String, default: 'Warrior Strong' },
  /** `[{ label, href }]`. */
  links: { type: Array, default: () => [] },
  /** Falls back to a copyright line for the current year. */
  meta: { type: String, default: '' },
})

const year = new Date().getFullYear()
const isCustomMark = computed(() => typeof props.mark === 'string' && props.mark.length > 0)
</script>

<template>
  <footer class="wsu-footer">
    <div class="wsu-footer__inner">
      <div
        v-if="mark !== false || $slots.mark"
        class="wsu-footer__mark"
        :role="isCustomMark ? undefined : 'img'"
        :aria-label="isCustomMark ? undefined : markAlt"
      >
        <slot name="mark">
          <img v-if="isCustomMark" :src="mark" :alt="markAlt" />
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
