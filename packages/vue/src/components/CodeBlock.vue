<script setup>
/**
 * A block of code with a button that copies it.
 *
 * The copy button carries no script of its own. `[data-wsu-codeblock]` and
 * `[data-wsu-codeblock-copy]` are read by the shared runtime in
 * `@waynestate/wayne-ui-css/theme`, the same module the static, raw-PHP and
 * Blade paths load directly, so the clipboard behaviour is one implementation
 * rather than four. `useChromeRuntime`, called once by `AppShell`, wires it up
 * for markup Vue has only just mounted.
 *
 * The three results are real elements, shown and hidden with `hidden` rather
 * than written in by script, so a reader inspecting the DOM sees the same
 * state a screen reader is told about. The button sits in its own row above
 * the code, in normal document flow, so nothing about its width, including
 * the longest of the three labels, can ever land on top of a line of code.
 *
 * `<pre>` carries `tabindex="0"` and `role="region"`, the same pairing
 * `DataTable`'s scroll wrapper uses: a line of code longer than the box
 * scrolls horizontally, and a scrollable region with nothing focusable
 * inside it (there is no link or button in a code sample) is otherwise
 * unreachable by keyboard, which is exactly what axe's
 * scrollable-region-focusable rule catches.
 */
import Icon from './Icon.vue'

defineProps({
  /** The literal text the button copies. Also what renders inside `<code>`. */
  code: { type: String, required: true },
  /** Shown above the code, such as `bash` or `json`. Omit when there is none worth naming. */
  lang: { type: String, default: '' },
  /** The noun the button and its announcement use: "Copy the {label}". */
  label: { type: String, default: 'code' },
})
</script>

<template>
  <div class="wsu-codeblock" data-wsu-codeblock :data-wsu-codeblock-label="label">
    <div class="wsu-codeblock__head">
      <span v-if="lang" class="wsu-codeblock__lang">{{ lang }}</span>
      <button class="wsu-btn wsu-btn--outline wsu-btn--sm wsu-codeblock__copy" type="button" data-wsu-codeblock-copy>
        <span class="wsu-codeblock__copy-state" data-wsu-codeblock-state="idle">
          <Icon name="copy" />
          Copy
        </span>
        <span class="wsu-codeblock__copy-state" data-wsu-codeblock-state="copied" hidden>
          <Icon name="check" />
          Copied
        </span>
        <span class="wsu-codeblock__copy-state" data-wsu-codeblock-state="failed" hidden>
          <Icon name="circle-alert" />
          Press Control or Command C
        </span>
        <span class="wsu-sr-only">the {{ label }}</span>
      </button>
    </div>

    <!--
      Announced separately from the button's own visible text, because a
      button whose content changes while it already has focus is not
      guaranteed to be re-announced; a role="status" region beside it is.
    -->
    <p class="wsu-codeblock__status wsu-sr-only" role="status" data-wsu-codeblock-status />

    <pre class="wsu-codeblock__pre" tabindex="0" role="region" :aria-label="label"><code class="wsu-codeblock__code">{{ code }}</code></pre>
  </div>
</template>
