<script setup>
/**
 * A labelled text input.
 *
 * The invalid state is three things at once: a thicker border, an inline
 * message with an icon, and `aria-invalid`, never the red border alone
 * (1.4.1, 3.3.1). Only the border comes from CSS, which is why the message is
 * part of the component rather than left to the page: a field that can be
 * rendered invalid without a message is a field that will be.
 *
 * The message comes from an `error` prop, an `errors` bag, or an ancestor's
 * `provideFormErrors()`, so an Inertia form passes `form.errors` once at the
 * top and every field finds its own by name.
 */
import Icon from './Icon.vue'
import { fieldProps, useField } from '../composables/field.js'

const props = defineProps({
  ...fieldProps,
  modelValue: { type: [String, Number], default: '' },
  type: { type: String, default: 'text' },
  placeholder: { type: String, default: '' },
  /**
   * Left to the caller and not defaulted. WCAG 1.3.5 wants the right token for
   * fields that collect information about the user, and there is no token this
   * component could guess that would be right more often than it was wrong.
   */
  autocomplete: { type: String, default: undefined },
})

defineEmits(['update:modelValue'])

const { id, hintId, errorId, error, describedBy } = useField(props)
</script>

<template>
  <div class="wsu-field">
    <label class="wsu-field__label" :for="id">
      {{ label }}
      <span v-if="required" class="wsu-field__required">(required)</span>
    </label>

    <!-- Above the control, so it is read before the user starts typing rather
         than discovered afterwards. -->
    <p v-if="hint" :id="hintId" class="wsu-field__hint">{{ hint }}</p>

    <input
      :id="id"
      class="wsu-input"
      :name="name"
      :type="type"
      :value="modelValue"
      :placeholder="placeholder"
      :required="required || undefined"
      :disabled="disabled || undefined"
      :autocomplete="autocomplete"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="describedBy"
      @input="$emit('update:modelValue', $event.target.value)"
    />

    <p v-if="error" :id="errorId" class="wsu-field__error">
      <Icon name="circle-alert" />
      {{ error }}
    </p>
  </div>
</template>
