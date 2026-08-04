<script setup>
/**
 * The component, actually running, on this page.
 *
 * The render function mounted here was compiled by the build from the same
 * sample string it server-rendered into the HTML tab and printed in the Vue
 * tab. So the thing you are looking at and the two tabs under it are one
 * component seen three ways, and there is no arrangement in which two of them
 * can disagree.
 *
 * Compiled at build time rather than here because the deployed
 * Content-Security-Policy has no `unsafe-eval`, and Vue's runtime compiler
 * calls `new Function`. With the compiler the gallery worked in development
 * and rendered 33 empty boxes in the container.
 *
 * It renders inline, in the site's own cascade, on purpose. Putting every
 * preview in an iframe would isolate the design system from the page it is
 * being shown on, and a component that only looks right in isolation is one
 * that breaks in the application that pasted it. That is the failure this
 * site exists to make impossible, so it does not get to hide behind a frame.
 *
 * The exception is page-level chrome. A sticky bar and a fixed drawer measure
 * themselves against the viewport, and there is no honest way to show that in
 * a 700px box. Those render in a real document instead, with the real
 * stylesheet, and say so.
 */
import { computed, defineComponent, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import * as library from '@waynestate/wayne-ui-vue'

import { isMounted } from '../gallery/examples.mjs'
import { previews } from '../generated/previews/index.js'

const props = defineProps({
  entry: { type: Object, required: true },
})

/**
 * Everything the library exports that could be a component.
 *
 * Taken from the package rather than listed, for the same reason the
 * generator does it: a sample that names a component the library no longer
 * has should fail rather than silently render nothing.
 */
const components = Object.fromEntries(
  Object.entries(library).filter(
    ([name, value]) =>
      /^[A-Z]/.test(name) && value && (typeof value === 'object' || typeof value === 'function'),
  ),
)

const isFrame = computed(() => props.entry.preview === 'frame')
const isNone = computed(() => props.entry.preview === 'none')

/**
 * A mounted entry with no compiled render function would draw an empty box and
 * say nothing about it. isMounted is shared with the generator, so if this ever
 * fires the two have been changed apart.
 */
if (isMounted(props.entry) && !previews[props.entry.slug]) {
  throw new Error(
    `No compiled render function for the ${props.entry.slug} preview. ` +
      'Re-run: node scripts/generate-gallery.mjs',
  )
}

/**
 * The preview's shape follows what is inside it.
 *
 * A row of buttons wants to wrap; a card or a table wants the full width; a
 * set of stats wants a grid. This is the site choosing a container, not the
 * site restyling a component.
 *
 * `block` sets `.site-preview-root` to `flex-direction: column`, which flips
 * the main axis its children lay out on. AppSearch used to be listed here,
 * and its `flex: 0 1 22rem` (a width basis, written for the row it forms
 * inside `.wsu-app-bar`) was read as a height basis instead, stretching the
 * preview to 22rem tall with the field centred inside it. AppSearch is a
 * single compact control, not a field with a label and hint stacked above
 * it, so it does not want the column layout in the first place; leaving it
 * out of `block` is what a field-shaped component gets by default.
 */
const shape = computed(() => {
  if (props.entry.slug === 'stat') return 'site-preview site-preview--grid'
  /**
   * Browser and Window are frames, the same relationship to their content
   * that Card has to its own: a caller's content decides what fills them, not
   * a fixed size chosen here. Left out of `block`, `.site-preview`'s flex row
   * gives each a content-based hypothetical main size the same way it would
   * an inline element, which is a flex row's ordinary behaviour, not a bug in
   * either component: with no width of their own to fall back on and short
   * sample content inside, they shrank to that content rather than reading as
   * the window or browser they are meant to be. Phone is not listed here: it
   * already carries its own inline-size: 100% up to its own device-shaped
   * cap, which resolves against the row's available space the same way a
   * flex item's explicit width always does, so it already fills correctly
   * without joining `block`.
     *
     * Terminal is here too, and why it was once left out is worth keeping: it
     * is a <pre>, so it does size off its own text, which is true and was the
     * wrong conclusion. Sized that way it came out 526 pixels wide in a 1066
     * pixel column, directly under a browser and a window that both filled
     * theirs, and three frames of three different widths on one page reads as a
     * mistake whatever the mechanism behind it. A terminal fills the space it
     * is given, the same as the other two.
   */
  const block = ['card', 'data-table', 'alert', 'input', 'select', 'textarea', 'radio-group',
    'error-summary', 'empty-state', 'tabs', 'breadcrumbs', 'page-header', 'pagination',
    'checkbox', 'skeleton', 'browser', 'window', 'terminal', 'divider']
  return block.includes(props.entry.slug) ? 'site-preview site-preview--block' : 'site-preview'
})

/* ---------------------------------------------------------------- inline */

const Rendered = computed(() =>
  defineComponent({
    name: `Preview${props.entry.name}`,
    components,
    data: () => structuredClone(props.entry.data ?? {}),
    methods: {
      /**
       * Toast is the only sample whose point is a side effect rather than
       * markup, so it gets the library's real queue rather than a stub.
       */
      notify() {
        library.pushToast({
          variant: 'success',
          title: 'Schedule saved',
          message: '12 credits, Winter 2027.',
        })
      },
    },
    /**
     * Compiled at build time, not here.
     *
     * The build turns the same sample string into a render function (see
     * scripts/generate-gallery.mjs). Compiling it in the browser would mean
     * `new Function`, which the deployed Content-Security-Policy blocks, so
     * the entire gallery renders blank in production and fine in development.
     */
    render: previews[props.entry.slug],
  }),
)

/* ----------------------------------------------------------------- frame */

const frame = ref(null)
const frameHeight = shallowRef(240)

/**
 * A closing script tag, assembled rather than written.
 *
 * The srcdoc below is a whole HTML document inside a template literal inside a
 * single-file component. Writing the two characters literally would end this
 * component's own script block, because the SFC is parsed as HTML before the
 * JavaScript is. Escaping it as `<\/script>` works and is the usual idiom, but
 * ESLint reads the JavaScript on its own, where the escape is genuinely
 * unnecessary, and reports it. Building the string keeps both parsers right.
 */
const CLOSE_SCRIPT = `</${'script'}>`

/**
 * The document a frame preview loads.
 *
 * It links /v2/wayne-ui.css, which copy-assets.mjs put there straight out of
 * packages/css/dist. That is the file a consumer downloads, not a copy Vite
 * has rewritten, so what renders in here is what renders in their application.
 */
const srcdoc = computed(() => {
  const theme = themeKey.value
  const dark = theme === 'wsu-dark'
  return `<!doctype html>
<html lang="en" data-theme="${theme}" class="${dark ? 'dark' : 'light'}" style="color-scheme:${dark ? 'dark' : 'light'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${props.entry.name}, live preview</title>
<link rel="stylesheet" href="/v2/wayne-ui-official.css">
<style>body { margin: 0 }</style>
</head>
<body>
${props.entry.source.html}
<script type="module" src="/v2/wayne-ui-theme.js">${CLOSE_SCRIPT}
<script>
  /*
    The parent's origin is written in here rather than read from
    location.origin. A srcdoc document reports its own origin as the string
    "null", which postMessage rejects as an invalid target, so reading it
    locally means every resize message throws.
  */
  /*
    document.body.scrollHeight is not the content's real height here. Docked
    chrome (the sidebar, and anything else sized off 100svb) caps its own
    block-size to this very iframe's viewport and scrolls internally, so
    body.scrollHeight reports back whatever height the iframe currently has,
    not what the content needs. Feeding that number straight back in as the
    next height cannot converge on the content: every round it is asked to
    shrink to fit itself, and it walks straight to the floor.

    A probe stylesheet breaks the loop. Overflow and max-block-size are
    lifted for one synchronous layout, document.documentElement.scrollHeight
    is read at that honest, unclamped size, and the probe is removed before
    anything paints. What is sent is how tall the content actually is, not
    how tall the iframe happened to be when asked.
  */
  const send = () => {
    const probe = document.createElement('style')
    probe.textContent = '*, ::before, ::after { overflow: visible !important; max-block-size: none !important; }'
    document.head.append(probe)
    const height = document.documentElement.scrollHeight
    probe.remove()
    parent.postMessage(
      { wsuPreview: ${JSON.stringify(props.entry.slug)}, height },
      ${JSON.stringify(origin)},
    )
  }
  new ResizeObserver(send).observe(document.body)
  addEventListener('load', send)
${CLOSE_SCRIPT}
</body>
</html>`
})

function onMessage(event) {
  if (event.source !== frame.value?.contentWindow) return
  if (event.data?.wsuPreview !== props.entry.slug) return
  frameHeight.value = Math.min(Math.max(event.data.height, 120), 900)
}

/**
 * The frame is rebuilt when the theme changes.
 *
 * Reaching into the frame's document to flip the attribute would be quicker,
 * but srcdoc is what sets the theme before first paint, and rewriting it is
 * the same code path a real page load takes. A preview that switches theme by
 * a route the product does not have is a preview of something else.
 */
const themeKey = shallowRef('wsu')
let observer = null

onMounted(() => {
  addEventListener('message', onMessage)
  if (!isFrame.value) return

  themeKey.value = document.documentElement.getAttribute('data-theme') ?? 'wsu'
  observer = new MutationObserver(() => {
    themeKey.value = document.documentElement.getAttribute('data-theme') ?? 'wsu'
  })
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
})

onBeforeUnmount(() => {
  removeEventListener('message', onMessage)
  observer?.disconnect()
})
</script>

<template>
  <p v-if="isNone" class="site-callout">{{ entry.previewNote }}</p>

  <template v-else-if="isFrame">
    <iframe
      :key="themeKey"
      ref="frame"
      class="site-frame"
      :title="`${entry.name}, live preview in its own document`"
      :srcdoc="srcdoc"
      :style="{ blockSize: `${frameHeight}px` }"
    />
    <!--
      Page-level chrome can render nothing at some widths on purpose (a closed
      drawer, say). The note explaining that lives beside the frame rather than
      inside it, because the frame shows only what a real consumer receives.
    -->
    <p
      v-if="entry.previewNote"
      class="site-callout"
      style="margin-block-start: var(--wsu-space-4)"
    >
      {{ entry.previewNote }}
    </p>
  </template>

  <div v-else :class="shape">
    <component :is="Rendered" />
  </div>
</template>
