<script setup>
/**
 * A single checkbox.
 *
 * The label wraps the input rather than sitting beside it with a `for`
 * attribute. Both are valid, but wrapping makes the text part of the click
 * target, which is what gets a checkbox comfortably past the 2.5.5 target size
 * without padding a 20px box out to 44px and leaving it looking wrong.
 *
 * A checkbox that must be ticked (terms, an attestation) gets its error
 * message here like any other field. `aria-invalid` goes on the input, not the
 * label, because the input is the thing that is invalid.
 */
import Icon from './Icon.vue'
import { fieldProps, useField } from '../composables/field.js'

const props = defineProps({
  ...fieldProps,
  modelValue: { type: [Boolean, Array], default: false },
  /** Only meaningful when `modelValue` is an array of selected values. */
  value: { type: [String, Number, Boolean], default: true },
})

const emit = defineEmits(['update:modelValue'])

const { id, hintId, errorId, error, describedBy } = useField(props)

const isChecked = () =>
  Array.isArray(props.modelValue) ? props.modelValue.includes(props.value) : !!props.modelValue

function onChange(event) {
  if (!Array.isArray(props.modelValue)) {
    emit('update:modelValue', event.target.checked)
    return
  }
  const next = new Set(props.modelValue)
  event.target.checked ? next.add(props.value) : next.delete(props.value)
  emit('update:modelValue', [...next])
}
</script>

<template>
  <div class="wsu-field">
    <label class="wsu-checkbox">
      <input
        :id="id"
        type="checkbox"
        :name="name"
        :value="value"
        :checked="isChecked()"
        :required="required || undefined"
        :disabled="disabled || undefined"
        :aria-invalid="error ? 'true' : undefined"
        :aria-describedby="describedBy"
        @change="onChange"
      />
      <span>
        <slot>{{ label }}</slot>
        <span v-if="required" class="wsu-field__required">(required)</span>
      </span>
    </label>

    <p v-if="hint" :id="hintId" class="wsu-field__hint">{{ hint }}</p>

    <p v-if="error" :id="errorId" class="wsu-field__error">
      <Icon name="circle-alert" />
      {{ error }}
    </p>
  </div>
</template>
