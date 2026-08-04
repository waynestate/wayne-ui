<script setup>
/**
 * A modal dialog, built on the native <dialog> element.
 *
 * Native, because `showModal()` gives us the four things hand-rolled modals
 * routinely get wrong, from the browser rather than from our own listeners:
 * focus moves into the dialog, focus is trapped there, everything behind it is
 * inert to both pointer and assistive technology, and Escape closes it (2.1.2).
 * It also returns focus to whatever opened it, so a keyboard user is not
 * dropped at the top of the document.
 *
 * What is left for us is the labelling: `aria-labelledby` pointing at the
 * heading, so the dialog announces what it is rather than "dialog".
 *
 * `dismissible: false` cancels the Escape key: appropriate only when closing
 * would lose work or leave the application in an undefined state, and never as
 * a way to force someone to read something.
 */
import { onMounted, ref, useId, useTemplateRef, watch } from 'vue'
import Icon from './Icon.vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '' },
  titleLevel: { type: Number, default: 2, validator: (n) => n >= 1 && n <= 6 },
  closeLabel: { type: String, default: 'Close dialog' },
  /** Allow Escape and the close button to dismiss. */
  dismissible: { type: Boolean, default: true },
})

const emit = defineEmits(['update:open', 'close'])

const uid = useId()
const titleId = `${uid}-title`
const dialog = useTemplateRef('dialog')

/**
 * Older browsers, and jsdom below the version that implements it, have <dialog>
 * without showModal(). Falling back to the `open` attribute renders a
 * non-modal dialog rather than nothing at all: degraded, but present and
 * operable, which is the right failure mode.
 */
const canShowModal = ref(true)
onMounted(() => {
  canShowModal.value = typeof dialog.value?.showModal === 'function'
  if (props.open) show()
})

function show() {
  const element = dialog.value
  if (!element || element.open) return
  if (canShowModal.value) element.showModal()
  else element.setAttribute('open', '')
}

function hide() {
  const element = dialog.value
  if (!element || !element.open) return
  if (canShowModal.value) element.close()
  else element.removeAttribute('open')
}

watch(
  () => props.open,
  (open) => (open ? show() : hide()),
)

/** Fired by the browser for Escape as well as close(), one place to sync state. */
function onClose() {
  emit('update:open', false)
  emit('close')
}

function onCancel(event) {
  if (props.dismissible) return
  event.preventDefault()
}

/**
 * Closes the element as well as emitting, so the dialog still works when the
 * caller uses it uncontrolled, `<Dialog title="…">` with no v-model, rather
 * than appearing to ignore its own close button.
 */
function requestClose() {
  hide()
  emit('update:open', false)
}
</script>

<template>
  <dialog
    ref="dialog"
    class="wsu-dialog"
    :aria-labelledby="title || $slots.title ? titleId : undefined"
    @close="onClose"
    @cancel="onCancel"
  >
    <div class="wsu-dialog__header">
      <component :is="`h${titleLevel}`" :id="titleId">
        <slot name="title">{{ title }}</slot>
      </component>
      <button
        v-if="dismissible"
        class="wsu-btn wsu-btn--icon wsu-btn--ghost"
        type="button"
        @click="requestClose"
      >
        <span class="wsu-sr-only">{{ closeLabel }}</span>
        <Icon name="x" />
      </button>
    </div>

    <slot />

    <div v-if="$slots.footer" class="wsu-dialog__footer">
      <slot name="footer" />
    </div>
  </dialog>
</template>
