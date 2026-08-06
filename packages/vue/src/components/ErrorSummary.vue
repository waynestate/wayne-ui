<script setup>
/**
 * The list of everything that failed validation, at the top of the form.
 *
 * WCAG 3.3.1 asks that errors be identified in text. On a long form that is not
 * enough on its own: a screen reader user who submits and is returned to the
 * top of the page has no way to know anything failed, and a sighted keyboard
 * user has to hunt for the red. So the summary is focused on appearance, and
 * each entry is a link to the field it describes.
 *
 * Focus, not `role="alert"`: when both are used the summary is announced
 * twice, once as a live region and once as the newly focused element. Focusing
 * also puts the keyboard where the errors are, which an announcement does not.
 * `role="alert"` is used when `autofocus` is turned off, so a summary that
 * appears without stealing focus is still announced, and also for a
 * resubmission that failed with the exact same errors as before: focus alone
 * would move there again, but nothing about a plain `<div>` receiving focus
 * for the second time is guaranteed to be read out, and a repeated failure is
 * exactly the case where the user most needs to hear that pressing Submit did
 * something.
 *
 * The links point at field ids, so give each field an explicit `id` matching
 * its `name` when you use this: the generated ids are stable within a render
 * but are not something a caller can predict.
 *
 * `data-wsu-error-summary="component"` opts this out of the shared runtime's
 * own focus handling in `@waynestate/wayne-ui-css/theme`, the same mechanism
 * `Carousel.vue`'s `data-wsu-carousel="component"` and `Toasts.vue`'s
 * `data-wsu-toasts="component"` already use. That runtime is what focuses
 * `.wsu-error-summary` on the three non-Vue paths, where every appearance is
 * a full page load; here the resubmission case above needs Vue's own
 * reactivity to detect, so this component keeps managing its own focus
 * rather than sharing the job. Binding both would focus the element twice on
 * every arrival, and on a resubmission race the runtime's focus against
 * `remountKey` tearing the element down and recreating it.
 */
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import { normalizeErrors } from '../composables/errors.js'

const props = defineProps({
  /** Any Laravel/Inertia error shape: a string map, a MessageBag, or `{ errors: … }`. */
  errors: { type: [Object, null], default: null },
  title: { type: String, default: 'There is a problem' },
  titleLevel: { type: Number, default: 2, validator: (n) => n >= 1 && n <= 6 },
  /** Maps a field name to the id of its control. */
  idFor: { type: Function, default: (name) => name },
  autofocus: { type: Boolean, default: true },
})

const root = useTemplateRef('root')

const items = computed(() =>
  Object.entries(normalizeErrors(props.errors)).map(([field, message]) => ({ field, message })),
)

const signature = computed(() => items.value.map((item) => `${item.field}:${item.message}`).join('|'))

/**
 * True only for a resubmission that failed with the exact same errors as last
 * time. `remountKey` forces the element below to be torn down and recreated
 * on that occurrence, because a live region that is already sitting in the DOM
 * with unchanged text never fires: nothing mutated for it to report. A fresh
 * node with `role="alert"` is announced on arrival instead, which is the one
 * thing that still works when the content itself has nothing new to say.
 */
const repeated = ref(false)
const remountKey = ref(0)
let lastSignature = null

async function focusSummary() {
  if (!props.autofocus || !items.value.length) return
  await nextTick()
  root.value?.focus({ preventScroll: false })
}

function arrive() {
  if (!items.value.length) {
    lastSignature = null
    repeated.value = false
    return
  }
  const isRepeat = lastSignature !== null && signature.value === lastSignature
  repeated.value = isRepeat
  lastSignature = signature.value
  if (isRepeat) remountKey.value += 1
  focusSummary()
}

onMounted(() => {
  lastSignature = items.value.length ? signature.value : null
  focusSummary()
})

/**
 * Fire on a *new arrival* of errors, not on every re-render.
 *
 * Watching only the joined field list missed the case that matters most: a
 * second submit that fails with the exact same fields wrong does not change
 * that list, so nothing ever refocused and the user got no response at all to
 * an explicit press of Submit. `errors` itself is watched too, by reference,
 * because Laravel and Inertia hand back a freshly built error bag on every
 * failed submission even when its contents are byte for byte what they were
 * last time, and that new object is the signal a resubmission happened. A
 * parent that mutates the same errors object in place while the user is still
 * typing changes neither signal, so correcting a field mid-thought still
 * leaves focus alone.
 */
watch(() => [props.errors, signature.value], arrive)
</script>

<template>
  <div
    v-if="items.length"
    :key="remountKey"
    ref="root"
    class="wsu-error-summary"
    data-wsu-error-summary="component"
    tabindex="-1"
    :role="!autofocus || repeated ? 'alert' : undefined"
  >
    <component :is="`h${titleLevel}`">{{ title }}</component>
    <ul class="wsu-error-summary__list">
      <li v-for="item in items" :key="item.field">
        <a :href="`#${idFor(item.field)}`">{{ item.message }}</a>
      </li>
    </ul>
  </div>
</template>
