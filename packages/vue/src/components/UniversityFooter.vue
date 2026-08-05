<script setup>
/**
 * The full university footer, for publicly accessible sites.
 *
 * Green in both themes, like the masthead: fixed identity, not application
 * furniture. Pair it with Masthead (or OfficialHeader/OfficialFooter if the
 * site must carry the real wayne.edu chrome).
 *
 * The address is an <address> element, which is what it is for; the link groups
 * are lists with visible headings referenced by aria-labelledby, so a screen
 * reader user gets the same grouping a sighted user sees rather than one long
 * undifferentiated run of links.
 */
import { useId } from 'vue'

defineProps({
  mark: { type: String, default: '' },
  markAlt: { type: String, default: 'Wayne State University' },
  href: { type: String, default: 'https://wayne.edu/' },
  /** Postal address lines. */
  address: { type: Array, default: () => [] },
  /** `[{ heading, links: [{ label, href }] }]`. */
  columns: { type: Array, default: () => [] },
  /**
   * The obligations a public university page is expected to carry. Defaulted
   * rather than left to each application, because "we forgot the
   * accessibility link" is not a mistake anyone should be able to make by
   * omission.
   *
   * Matches the official footer's own legal row exactly: the university
   * publishes one combined privacy and policies page, not separate privacy
   * and non-discrimination pages, so this does not invent either.
   */
  legal: {
    type: Array,
    default: () => [
      { label: 'Accessibility', href: 'https://wayne.edu/accessibility/' },
      { label: 'Privacy and University Policies', href: 'https://wayne.edu/policies' },
    ],
  },
  copyright: { type: String, default: '' },
})

const uid = useId()
const year = new Date().getFullYear()
</script>

<template>
  <footer class="wsu-university-footer">
    <div class="wsu-university-footer__inner">
      <div class="wsu-university-footer__top">
        <div>
          <a class="wsu-university-footer__mark" :href="href">
            <slot name="mark">
              <img v-if="mark" :src="mark" :alt="markAlt" />
              <span v-else>{{ markAlt }}</span>
            </slot>
          </a>
          <address v-if="address.length" class="wsu-university-footer__address">
            <template v-for="(line, index) in address" :key="index">
              {{ line }}<br v-if="index < address.length - 1" />
            </template>
          </address>
        </div>

        <div v-for="(column, index) in columns" :key="column.heading || index">
          <p class="wsu-university-footer__heading" :id="`${uid}-col-${index}`">
            {{ column.heading }}
          </p>
          <ul class="wsu-university-footer__list" :aria-labelledby="`${uid}-col-${index}`">
            <li v-for="link in column.links" :key="link.href + link.label">
              <a :href="link.href">{{ link.label }}</a>
            </li>
          </ul>
        </div>
      </div>

      <div class="wsu-university-footer__bottom">
        <ul class="wsu-university-footer__legal">
          <li v-for="link in legal" :key="link.href + link.label">
            <a :href="link.href">{{ link.label }}</a>
          </li>
        </ul>
        <p class="wsu-university-footer__copyright">
          {{ copyright || `© ${year} Wayne State University` }}
        </p>
      </div>
    </div>
  </footer>
</template>
