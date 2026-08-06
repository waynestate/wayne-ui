<script setup>
/* eslint-disable no-useless-escape -- the three `<\/script>` tags below are
   inside a template literal that builds a whole HTML document. The backslash
   means nothing to JavaScript, which is why the rule objects, and everything
   to the HTML parser: without it the closing tag ends this script block
   rather than sitting inside the string. */
/**
 * A live component preview.
 *
 * The markup runs inside an iframe against /v2/wayne-ui.css and /v2/wayne-ui-theme.js,
 * the same files the collect-assets step copied out of packages/css/dist. A
 * preview styled or driven by anything else proves nothing about what ships:
 * the runtime is what binds a table's sort buttons, moves focus and
 * `aria-selected` between tabs, and fetches the icon sprite, so a preview
 * that skips it looks right and does nothing when clicked.
 *
 * The frame also isolates the two stylesheets from each other. The docs site
 * has its own reset and its own light and dark handling, and letting those two
 * cascades touch would mean a preview could look right here and wrong in an
 * application, or the reverse.
 *
 * Each preview carries its own theme switch, defaulting to light. WayneUI's
 * own rule is that an application starts light and does not follow the
 * operating system, and a reader still has to be able to check dark, which is
 * where most color defects have turned up.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { withBase } from 'vitepress'

const props = defineProps({
  /** Raw markup. Class names in it are checked against the contract at build time. */
  html: { type: String, required: true },
  /** Names the frame for anyone tabbing into it. */
  title: { type: String, required: true },
})

const LIGHT = 'wsu'
const DARK = 'wsu-dark'

const theme = ref(LIGHT)
const frame = ref(null)
const height = ref(120)

/**
 * Sample code writes the path a real install uses. This site serves the same
 * files from /v2, so the prefix is swapped here rather than every sample
 * carrying a URL that only makes sense inside the documentation.
 *
 * Through withBase, and that matters more than it looks. A frame built from
 * `srcdoc` resolves relative and root-relative URLs against the parent
 * document's URL, so a bare /v2/wayne-ui.css reaches the showcase site's copy
 * of the stylesheet rather than this site's. Both copies come out of
 * packages/css/dist and are byte for byte identical today, so the frame would
 * render correctly and prove nothing: the preview exists to show what the
 * documented file does, and it has to be loading the documented file.
 */
const V2 = withBase('/v2/')
const markup = computed(() => props.html.replace(/\/assets\/wayne-ui\//g, V2))

/**
 * The target this page passes to the frame's own postMessage call.
 *
 * VitePress prerenders this component in Node, where there is no `location`,
 * so it cannot be read at module scope the way a browser-only file would.
 * `typeof` guards that: it reports 'undefined' for a name that was never
 * declared instead of throwing, which is what makes checking for it safe on
 * the server.
 *
 * So every prerendered page ships the '*' branch, not the origin one. That is
 * the normal case here rather than the exception, and it is fine, but only
 * because of something else: the listener below accepts a message solely when
 * its source is this component's own frame. That check is what protects this,
 * not the target origin, and it holds however the page was rendered. The
 * message itself is one number, a height, sent from a srcdoc frame whose
 * parent is the page that wrote it.
 */
const PARENT_ORIGIN = typeof location === 'undefined' ? '*' : location.origin

const srcdoc = computed(() => {
  const dark = theme.value === DARK
  return `<!doctype html>
<html lang="en" data-theme="${theme.value}" class="${dark ? 'dark' : 'light'}" style="color-scheme:${dark ? 'dark' : 'light'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${props.title}, live preview</title>
<script>
  // Pin this frame's theme before wayne-ui-theme.js's own module script (below,
  // deferred by "type=module" and so guaranteed to run after this one) reads
  // resolveTheme(). That function's own rule, correctly, is that an explicit
  // choice wins over the operating system: this frame's Light/Dark buttons ARE
  // that explicit choice, and the honest way to tell the runtime is the same
  // channel it already trusts for one, a stored preference, without touching
  // the real one.
  //
  // A real one is exactly what is at stake: an "about:srcdoc" document shares
  // localStorage with the page that wrote it, so without this shim, reading OR
  // writing the "wsu-theme" key here would be reading or writing this
  // documentation site's own site-wide dark mode preference. Reading it is why
  // every preview on every page once rendered whatever the reader had last
  // chosen for the site itself, regardless of which button was pressed here;
  // writing it is what a preview's own theme toggle (see AppBar) would
  // otherwise do back to the reader's real preference the moment it was
  // clicked. This object is a plain in-memory stand-in, seeded with this
  // frame's own pinned choice, that never reaches the real store in either
  // direction: resolveTheme() finds an explicit value and never falls through
  // to the OS, and a runtime write from inside the frame (toggling a preview's
  // own control) lands here instead of on the reader's site.
  (function () {
    var KEY = 'wsu-theme'
    var store = {}
    store[KEY] = ${JSON.stringify(theme.value)}
    var shim = {
      getItem: function (key) {
        return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null
      },
      setItem: function (key, value) { store[key] = String(value) },
      removeItem: function (key) { delete store[key] },
      clear: function () { store = {} },
      key: function (index) { return Object.keys(store)[index] || null },
    }
    Object.defineProperty(shim, 'length', { get: function () { return Object.keys(store).length } })
    try {
      Object.defineProperty(window, 'localStorage', { value: shim, configurable: true })
    } catch (e) {
      // A browser that refuses to let a frame shadow its own localStorage
      // leaves resolveTheme() reading the real one, the pre-fix behavior,
      // rather than throwing and breaking the preview outright.
    }
  })()
<\/script>
<link rel="stylesheet" href="${V2}wayne-ui.css">
<style>
  html { background: var(--wsu-surface); }
  body { margin: 0; padding: var(--wsu-space-4); }
</style>
</head>
<body>
${markup.value}
<script type="module" src="${V2}wayne-ui-theme.js"><\/script>
<script>
  // Report the content height so the frame does not scroll. A preview with its
  // own scrollbar hides exactly the thing someone opened it to look at.
  //
  // body.scrollHeight, not documentElement.scrollHeight. The root element is at
  // least as tall as the viewport, and the viewport here is the iframe, whose
  // height is what is being measured. Measuring the root means the frame can
  // grow and never shrink.
  //
  // The theme script above changes the DOM after this one has already run
  // once (it injects the sprite, and a table with no rows sorted yet still
  // gets a resize once the runtime has bound its sort buttons), so the
  // ResizeObserver matters as much as the initial send: a frame sized before
  // the runtime finishes running would be sized for markup that has not
  // settled yet.
  //
  // The target origin is the parent's own, read here rather than inside the
  // handler, because a srcdoc document reports its own origin as the string
  // "null", which postMessage refuses as a target.
  var send = function () {
    parent.postMessage({ wsuPreview: document.body.scrollHeight }, ${JSON.stringify(PARENT_ORIGIN)})
  }
  new ResizeObserver(send).observe(document.body)
  addEventListener('load', send)
  send()
<\/script>
</body>
</html>`
})

function onMessage(event) {
  if (event.source !== frame.value?.contentWindow) return
  const value = event.data?.wsuPreview
  if (typeof value === 'number' && value > 0) height.value = Math.ceil(value)
}

/**
 * The frame may finish loading before this component has mounted its listener,
 * in which case the first message is lost and the preview keeps its placeholder
 * height forever. Reading the height directly on load closes that race; srcdoc
 * frames are same-origin, so the document is readable.
 */
function measure() {
  const body = frame.value?.contentDocument?.body
  if (body?.scrollHeight) height.value = Math.ceil(body.scrollHeight)
}

onMounted(() => {
  window.addEventListener('message', onMessage)
  measure()
})
onBeforeUnmount(() => window.removeEventListener('message', onMessage))
</script>

<template>
  <div class="wsu-preview">
    <div class="wsu-preview__bar">
      <p class="wsu-preview__label">Preview</p>

      <!--
        A group of two toggles rather than a single switch. "Light" and "Dark"
        each say what they do; a single button labeled with the theme it is
        currently in and the theme it would move to is the control everybody
        gets wrong.
      -->
      <div class="wsu-preview__themes" role="group" aria-label="Preview theme">
        <button
          type="button"
          class="wsu-preview__theme"
          :aria-pressed="theme === LIGHT"
          @click="theme = LIGHT"
        >
          Light
        </button>
        <button
          type="button"
          class="wsu-preview__theme"
          :aria-pressed="theme === DARK"
          @click="theme = DARK"
        >
          Dark
        </button>
      </div>
    </div>

    <iframe
      ref="frame"
      class="wsu-preview__frame"
      :title="`${title}, live preview in the ${theme === DARK ? 'dark' : 'light'} theme`"
      :srcdoc="srcdoc"
      :style="{ height: `${height}px` }"
      @load="measure"
    />
  </div>
</template>

<style scoped>
.wsu-preview {
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  overflow: hidden;
  margin: 20px 0;
  background: var(--vp-c-bg-soft);
}

.wsu-preview__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 6px 6px 12px;
  border-bottom: 1px solid var(--vp-c-divider);
}

.wsu-preview__label {
  margin: 0;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--vp-c-text-2);
}

.wsu-preview__themes {
  display: flex;
  gap: 4px;
}

.wsu-preview__theme {
  min-height: 32px;
  padding: 4px 12px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-size: 13px;
  line-height: 1.4;
  cursor: pointer;
}

.wsu-preview__theme:hover {
  border-color: var(--vp-c-brand-1);
}

/* The pressed state is a fill and a weight change, so it survives without
   color vision and in a printout. */
.wsu-preview__theme[aria-pressed='true'] {
  background: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-bg);
  font-weight: 700;
}

.wsu-preview__frame {
  display: block;
  width: 100%;
  border: 0;
  background: #fff;
  transition: height 120ms ease;
}

@media (prefers-reduced-motion: reduce) {
  .wsu-preview__frame {
    transition: none;
  }
}
</style>
