<script setup>
/**
 * A labelled native <select>. Same error contract as Input.
 *
 * Native on purpose. A custom listbox has to reimplement type-ahead, the
 * platform's own picker on touch, and every keyboard convention the user
 * already knows, and it will be worse at all three. WayneUI only replaces a
 * native control when the native one genuinely cannot do the job.
 *
 * `placeholder` renders a disabled first option rather than a selectable empty
 * one, so "choose a term" cannot be submitted as an answer.
 */
import Icon from './Icon.vue'
import { fieldProps, useField } from '../composables/field.js'

const props = defineProps({
  ...fieldProps,
  modelValue: { type: [String, Number], default: '' },
  /** `[{ value, label }]`, or plain strings. */
  options: { type: Array, default: () => [] },
  placeholder: { type: String, default: '' },
})

defineEmits(['update:modelValue'])

const { id, hintId, errorId, error, describedBy } = useField(props)

const valueOf = (option) => (typeof option === 'object' ? option.value : option)
const labelOf = (option) => (typeof option === 'object' ? option.label : option)
</script>

<template>
  <div class="wsu-field">
    <label class="wsu-field__label" :for="id">
      {{ label }}
      <span v-if="required" class="wsu-field__required">(required)</span>
    </label>

    <p v-if="hint" :id="hintId" class="wsu-field__hint">{{ hint }}</p>

    <select
      :id="id"
      class="wsu-select"
      :name="name"
      :value="modelValue"
      :required="required || undefined"
      :disabled="disabled || undefined"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="describedBy"
      @change="$emit('update:modelValue', $event.target.value)"
    >
      <option v-if="placeholder" value="" disabled>{{ placeholder }}</option>
      <slot>
        <option v-for="option in options" :key="valueOf(option)" :value="valueOf(option)">
          {{ labelOf(option) }}
        </option>
      </slot>
    </select>

    <p v-if="error" :id="errorId" class="wsu-field__error">
      <Icon name="circle-alert" />
      {{ error }}
    </p>
  </div>
</template>
