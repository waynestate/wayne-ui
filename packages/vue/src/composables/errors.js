/**
 * Validation errors, in the shapes Laravel actually hands you.
 *
 * Three of them, and a component that only understands one will silently show
 * nothing for the other two:
 *
 *   Inertia page prop      { 'address.city': 'The city field is required.' }
 *   Laravel MessageBag     { 'address.city': ['The city field is required.'] }
 *   A JSON API envelope    { errors: { 'address.city': [...] } }
 *
 * Note the dotted keys. `errors['address.city']` is a flat string key, not a
 * path: a field named "address.city" must look itself up literally, which is
 * why nothing here splits on dots.
 *
 * Fields find their own message by name, so a form is wired by passing the
 * error bag once at the top rather than threading a prop through every input.
 */
import { computed, inject, provide, toValue } from 'vue'

export const formErrorsKey = Symbol('wsu-form-errors')

/**
 * Flatten any of the supported shapes to `{ field: 'first message' }`.
 *
 * Only the first message per field is kept. Laravel returns every failed rule,
 * and reading four variations of "this field is required" is noise rather than
 * help; the summary and the field both show the first, which is the one the
 * user can act on.
 */
export function normalizeErrors(errors) {
  const source = errors && typeof errors === 'object' && !Array.isArray(errors) ? errors : {}
  const bag = source.errors && typeof source.errors === 'object' ? source.errors : source
  const out = {}

  for (const [field, value] of Object.entries(bag)) {
    const message = Array.isArray(value) ? value[0] : value
    if (typeof message === 'string' && message.length) out[field] = message
  }

  return out
}

/**
 * Publish an error bag to every field below this component.
 *
 * Accepts a ref, a getter or a plain object, so `provideFormErrors(() => form.errors)`
 * on an Inertia `useForm` stays live as the server responds.
 */
export function provideFormErrors(errors) {
  const normalized = computed(() => normalizeErrors(toValue(errors)))
  provide(formErrorsKey, normalized)
  return normalized
}

/**
 * The message for one field: an explicit `error` prop wins, then a locally
 * passed bag, then whatever an ancestor provided.
 *
 * The explicit prop comes first so a component can always be driven directly:
 * a docs example or a test should not have to stand up a provider.
 */
export function useFieldError(props) {
  const injected = inject(formErrorsKey, null)

  return computed(() => {
    if (props.error) return props.error
    const local = props.errors ? normalizeErrors(props.errors) : null
    const bag = local ?? (injected ? injected.value : null)
    if (!bag || !props.name) return ''
    return bag[props.name] ?? ''
  })
}

/** Props every field control shares, so the three shapes are accepted uniformly. */
export const fieldErrorProps = {
  /** Field name, also the key looked up in the error bag. */
  name: { type: String, default: '' },
  /** An explicit message. Overrides anything found in a bag. */
  error: { type: String, default: '' },
  /** A local error bag, in any of the supported Laravel/Inertia shapes. */
  errors: { type: [Object, null], default: null },
}
