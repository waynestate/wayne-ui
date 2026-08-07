<script>
/**
 * The one summary allowed to hold focus right now, shared by every mounted
 * `ErrorSummary`.
 *
 * This lives in a plain `<script>` block rather than inside `<script setup>`
 * on purpose: `<script setup>` compiles into the body of each instance's own
 * `setup()`, so anything declared there is per-instance, not shared. A plain
 * `<script>` block in the same file is hoisted to module scope instead, which
 * is the one place every mounted copy of this component can all see.
 * `null` means no instance currently holds the claim, so the next arrival is
 * free to take it. Nothing here touches `document` or `window`, so this
 * stays safe to evaluate during server rendering.
 */
let claimant = null
</script>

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
 *
 * Opting out of the runtime means a page with more than one `ErrorSummary`,
 * a form embedded inside another, or two independent forms, gets no
 * coordination from it either, so this component reproduces the runtime's own
 * rule itself: only one instance ever takes focus at a time, and every other
 * instance currently showing errors is demoted to `role="alert"` instead, so
 * it is announced rather than silently skipped. The claim lives in the plain
 * `<script>` block above, outside any one instance's `setup()`, because that
 * is the only place shared by every mounted copy of this component. An
 * instance gives its claim back when its errors clear or it unmounts, at
 * which point the next arrival is free to take it, the same as the first
 * ever did.
 */
import { computed, nextTick, onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue'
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

/**
 * This instance's own key into the module-scope `claimant` above. A `Symbol`
 * rather than the component's `uid` or similar, because nothing about it
 * needs to mean anything beyond being unique to this mounted copy.
 */
const token = Symbol('error-summary')

/**
 * True once another instance has already claimed focus, so this one carries
 * `role="alert"` instead of taking focus, the same demotion the shared
 * runtime gives a second summary present at init.
 */
const demoted = ref(false)

function claimFocus() {
  // A passive instance takes no part in coordination: `autofocus: false`
  // already renders `role="alert"` and never focuses, which is the whole of
  // what it owes. Claiming anyway would spend the one focus slot on an
  // instance that will never use it, demoting the summary that actually
  // wanted focus, and it is also what the shared runtime's contract says:
  // opting out opts out of all of this, on every path.
  if (!props.autofocus) return
  if (claimant === null) {
    claimant = token
    demoted.value = false
  } else if (claimant !== token) {
    demoted.value = true
  }
}

function releaseFocus() {
  if (claimant === token) claimant = null
  demoted.value = false
}

async function focusSummary() {
  if (!props.autofocus || !items.value.length || demoted.value) return
  await nextTick()
  root.value?.focus({ preventScroll: false })
}

function arrive() {
  if (!items.value.length) {
    if (lastSignature !== null) releaseFocus()
    lastSignature = null
    repeated.value = false
    return
  }
  const isNewArrival = lastSignature === null
  const isRepeat = !isNewArrival && signature.value === lastSignature
  repeated.value = isRepeat
  lastSignature = signature.value
  if (isRepeat) remountKey.value += 1
  if (isNewArrival) claimFocus()
  focusSummary()
}

onMounted(() => {
  if (items.value.length) {
    lastSignature = signature.value
    claimFocus()
  } else {
    lastSignature = null
  }
  focusSummary()
})

onUnmounted(() => {
  releaseFocus()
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
    :role="!autofocus || repeated || demoted ? 'alert' : undefined"
  >
    <component :is="`h${titleLevel}`">{{ title }}</component>
    <ul class="wsu-error-summary__list">
      <li v-for="item in items" :key="item.field">
        <a :href="`#${idFor(item.field)}`">{{ item.message }}</a>
      </li>
    </ul>
  </div>
</template>
