/**
 * The wiring every form control needs, in one place.
 *
 * Three ids, one message and one aria-describedby. Written once because it is
 * the part that is easy to get subtly wrong, a hint that is on screen but not
 * referenced, an error message announced only when the user happens to
 * re-enter the field, and a subtle mistake here is invisible until someone
 * relies on it.
 */
import { computed, useId } from 'vue'
import { fieldErrorProps, useFieldError } from './errors.js'

/** Props shared by Input, Select, Textarea, Checkbox and Radio. */
export const fieldProps = {
  ...fieldErrorProps,
  label: { type: String, default: '' },
  /** Guidance shown above the control, and referenced by aria-describedby. */
  hint: { type: String, default: '' },
  /**
   * Adds "(required)" beside the label as well as the `required` attribute. A
   * bare asterisk is announced as "star" or skipped entirely depending on the
   * screen reader, so the word is what appears.
   */
  required: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  /** Override the generated id: needed when a server-rendered label points at it. */
  id: { type: String, default: '' },
}

export function useField(props) {
  const uid = useId()
  const id = computed(() => props.id || uid)
  const hintId = computed(() => `${id.value}-hint`)
  const errorId = computed(() => `${id.value}-error`)
  const error = useFieldError(props)

  /**
   * Both the hint and the error are referenced, in DOM order, so the two are
   * read in the order they appear on screen. Undefined rather than an empty
   * string when there is nothing to point at: `aria-describedby=""` is a
   * dangling reference, and some screen readers report it as one.
   */
  const describedBy = computed(() => {
    const ids = []
    if (props.hint) ids.push(hintId.value)
    if (error.value) ids.push(errorId.value)
    return ids.length ? ids.join(' ') : undefined
  })

  return { id, hintId, errorId, error, describedBy }
}
