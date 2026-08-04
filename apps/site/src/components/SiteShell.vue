<script setup>
/**
 * The site's own chrome, from the design system it is advertising.
 *
 * This is the internal application template: a compact bar, the shield, and
 * WayneUI's own footer. Not the publicly accessible one, even though this
 * site is publicly reachable, because the choice between the two is about
 * how much university identity a page carries and a developer tool is not a
 * marketing surface (ADR-0001). The publicly accessible template is on the
 * templates page, rendered at full size, which is a better argument for it
 * than wrapping this site in it would be.
 *
 * There is nothing bespoke here. AppShell, AppBar, Footer and SkipLink are
 * imported from @waynestate/wayne-ui-vue exactly as an application would
 * import them, and the theme toggle in the bar is the component's own.
 */
import { AppBar, AppShell, Footer, SkipLink } from '@waynestate/wayne-ui-vue'

import { FOOTER_LINKS, navFor } from '../lib/site.mjs'

const props = defineProps({
  /** Current path, so the bar can mark its own item aria-current="page". */
  current: { type: String, default: '/' },
})

const nav = navFor(props.current)
</script>

<template>
  <SkipLink target="main" />

  <AppShell>
    <template #bar>
      <!--
        The mark and the name are one lockup in the brand slot, rather than the
        `mark` prop plus a divider.

        The prop's divider exists to separate the university's identity from
        the tool's, which is the right call for an application built with
        WayneUI and the wrong one for WayneUI's own site, where the mark and
        the name are the same identity.

        mark-reverse.svg rather than mark-mono.svg, because the bar is brand
        green and the reverse variant is the one drawn for a dark surface. It
        stays an img rather than becoming a CSS mask: a mask carries a single
        colour, and the gold tab is gold in every variant of the mark.

        alt="" because the word beside it says the same thing. An accessible
        name here would read "WayneUI WayneUI".

        The university shield is not on this bar on purpose. This site is not a
        Wayne State application; it is the design system those applications
        use. Unit marks come from MarComm's asset library rather than being
        invented, so this one sits beside the university identity rather than
        borrowing it.
      -->
      <!--
        AppBar's `drawer` prop defaults to 'app-sidebar', so the hamburger
        renders whether or not the page has a drawer for it to open. It used
        to render on every page and open a drawer that only existed on three
        of them: on the home and templates pages the button was a visible
        36px control labelled "Open navigation menu" with no aria-expanded
        and no listener, because the element its aria-controls named was not
        on the page. axe and Lighthouse both pass a page like that, which is
        why it survived. Passing null when the page has genuinely built no
        drawer keeps the trigger and the drawer together; the real fix was
        giving every page a drawer, which is what `#sidebar` below now does
        even where a page has no table of contents to put in it.
      -->
      <AppBar title="" :nav="nav" :drawer="$slots.sidebar ? 'app-sidebar' : null">
        <template #brand>
          <a class="wsu-app-bar__brand site-brand" href="/">
            <img class="site-brand__mark" src="/brand/mark-reverse.svg" alt="" width="64" height="64">
            WayneUI
          </a>
        </template>
      </AppBar>
    </template>

    <!--
      Forwarded rather than declared here, because what each page's Sidebar
      carries beyond the primary navigation differs: a table of contents on
      Components, Tokens and Accessibility, and nothing beyond the primary
      navigation itself on the home and templates pages. AppShell infers the
      two-column layout from whether this slot has content, so every page
      passing a Sidebar now gets that layout, consistently, rather than the
      home and templates pages being the two exceptions with no drawer at all.
    -->
    <template v-if="$slots.sidebar" #sidebar>
      <slot name="sidebar" />
    </template>

    <slot />

    <template #footer>
      <!--
        The mark slot, not the mark prop.

        `.wsu-footer__mark` draws Warrior Strong itself, as a background image,
        and swaps to the reverse file under [data-theme='wsu-dark']. The prop
        puts an <img> of one fixed variant inside that element, so the green
        mark sat on top of the themed one and the footer showed the wrong
        variant in dark mode. The slot keeps the element, and therefore the
        themed background, without the image.

        The visually hidden text is the accessible name. The element the
        stylesheet draws into carries no role or label of its own on this path,
        and a mark with no name is an unlabelled graphic. The static template
        spells the same thing as role="img" with aria-label, which is a
        difference between the two paths worth knowing about.
      -->
      <Footer
        :links="FOOTER_LINKS"
        meta="WayneUI 2.0. Wayne State University, Computing and Information Technology."
      >
        <template #mark>
          <span class="wsu-sr-only">Warrior Strong</span>
        </template>
      </Footer>
    </template>
  </AppShell>
</template>
