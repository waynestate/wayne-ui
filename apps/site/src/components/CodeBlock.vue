<script setup>
/**
 * Highlighted code, with a copy button.
 *
 * The markup arrives already highlighted from the build (see
 * scripts/generate-gallery.mjs), as spans carrying both themes as custom
 * properties, so nothing here loads a highlighter and the theme toggle
 * recolours the code with no JavaScript at all.
 *
 * The copy button is a real button, before the code in the DOM, and it
 * announces its own result. A button that changes its label silently is one a
 * screen reader user presses twice because nothing said it worked.
 */
import { onBeforeUnmount, ref } from 'vue'
import { Button, Icon } from '@waynestate/wayne-ui-vue'

const props = defineProps({
  /** Shiki output. */
  html: { type: String, required: true },
  /** The plain text the button copies. */
  source: { type: String, required: true },
  /** Named in the button so several on one page are told apart. */
  label: { type: String, default: 'code' },
})

const state = ref('idle')
let timer = null

async function copy() {
  clearTimeout(timer)
  try {
    await navigator.clipboard.writeText(props.source)
    state.value = 'copied'
  } catch {
    // A denied clipboard permission is not an error the reader can act on,
    // but silence would look like the button did nothing.
    state.value = 'failed'
  }
  timer = setTimeout(() => {
    state.value = 'idle'
  }, 2500)
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="site-codeblock">
    <!--
      The button sits in its own row above the code rather than floating over
      it, so nothing about its width, including the longest label below, can
      ever land on top of a line of code.
    -->
    <div class="site-codeblock__head">
      <Button class="site-codeblock__copy" variant="outline" size="sm" @click="copy">
        <span v-if="state === 'idle'" class="site-copied">
          <Icon name="clipboard-list" />
          Copy
        </span>
        <span v-else-if="state === 'copied'" class="site-copied">
          <Icon name="check" />
          Copied
        </span>
        <span v-else class="site-copied">
          <Icon name="circle-alert" />
          Press Control or Command C
        </span>
        <span class="wsu-sr-only">the {{ label }}</span>
      </Button>
    </div>

    <!--
      The result is announced as well as shown. role="status" is polite, so it
      does not interrupt, and it is emptied between states so the same word
      announces again if the button is pressed twice.
    -->
    <p class="wsu-sr-only" role="status">
      <template v-if="state === 'copied'">The {{ label }} was copied to the clipboard.</template>
      <template v-else-if="state === 'failed'">
        The clipboard is not available. Select the {{ label }} and copy it with Control or Command C.
      </template>
    </p>

    <!--
      Shiki output, produced at build time from a file in this repository.
      Nothing user-supplied reaches it, and there is no request path that could
      put anything else here: the site is static and this string is compiled
      into the bundle.
    -->
    <!-- eslint-disable-next-line vue/no-v-html -->
    <div class="site-code" v-html="html" />
  </div>
</template>
