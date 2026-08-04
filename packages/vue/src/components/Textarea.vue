<script setup>
/**
 * A labelled multi-line input. Same error contract as Input.
 *
 * The stylesheet allows vertical resizing only. Horizontal resizing lets a user
 * drag the field wider than its container and force the page to scroll
 * sideways, which is the thing 1.4.10 exists to prevent.
 */
import Icon from './Icon.vue'
import { fieldProps, useField } from '../composables/field.js'

const props = defineProps({
  ...fieldProps,
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  rows: { type: Number, default: 4 },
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

    <p v-if="hint" :id="hintId" class="wsu-field__hint">{{ hint }}</p>

    <textarea
      :id="id"
      class="wsu-textarea"
      :name="name"
      :rows="rows"
      :value="modelValue"
      :placeholder="placeholder"
      :required="required || undefined"
      :disabled="disabled || undefined"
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
