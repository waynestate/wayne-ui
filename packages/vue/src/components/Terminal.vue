<script setup>
/**
 * A recorded terminal session: what running something looked like, not code
 * to take away.
 *
 * wsu-codeblock already owns the job of presenting code somebody is meant to
 * copy, with a language label and a copy button. This is for the opposite
 * case, a transcript, so it carries neither: offering to copy a screenshot of
 * a terminal would claim the lines are something they are not.
 *
 * Each line's prompt is illustration rather than content, the same relation
 * a timeline's marker has to its entry, so it is aria-hidden and marked
 * unselectable. The line's own text carries everything a reader needs and is
 * never touched by that.
 */
const props = defineProps({
  /**
   * `[{ prompt, text, highlight }]`. `prompt` is optional, for continuation
   * lines with no leading `$` or `>`. `highlight` marks the one line an
   * example is actually about.
   */
  lines: { type: Array, required: true },
  /** Names the scrollable region for a line too long to fit (2.1.1). */
  label: { type: String, default: 'terminal output' },
  /** Scrolls a long line instead of wrapping it. See wsu-terminal--nowrap. */
  nowrap: { type: Boolean, default: false },
  /**
   * `''` | `brand` | `accent` | `success` | `danger`. The panel is a fixed
   * near-black by default, the same in both themes, because a real terminal
   * does not repaint when the page around it changes theme. This is the one
   * fixed set of colours a caller can ask for instead, drawn from the
   * semantic layer so every option is already proven at 7:1 against its own
   * text in both themes.
   */
  variant: { type: String, default: '' },
})

const allowedVariants = ['brand', 'accent', 'success', 'danger']
const variantClass = () =>
  allowedVariants.includes(props.variant) ? `wsu-terminal--${props.variant}` : ''
</script>

<template>
  <pre :class="['wsu-terminal', variantClass(), { 'wsu-terminal--nowrap': nowrap }]" tabindex="0" role="region" :aria-label="label"><code v-for="(line, index) in lines" :key="index" :class="['wsu-terminal__line', { 'wsu-terminal__line--highlight': line.highlight }]"><span v-if="line.prompt" class="wsu-terminal__prompt" aria-hidden="true">{{ line.prompt }}</span>{{ line.text }}</code></pre>
</template>
