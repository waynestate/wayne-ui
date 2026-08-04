<script setup>
/**
 * One radio button.
 *
 * A radio is never meaningful on its own: it is one of a set, and the set
 * needs a name. Use RadioGroup unless you are building the grouping yourself
 * with a <fieldset> and <legend>; a bare radio with only its own label leaves a
 * screen reader user hearing "Fall 2027, radio button, 3 of 3" with no idea
 * what the question was (1.3.1, 3.3.2).
 */
defineProps({
  modelValue: { type: [String, Number, Boolean], default: '' },
  value: { type: [String, Number, Boolean], required: true },
  label: { type: String, default: '' },
  name: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  /** Set by RadioGroup so the whole set points at one message. */
  describedBy: { type: String, default: undefined },
  invalid: { type: Boolean, default: false },
})

defineEmits(['update:modelValue'])
</script>

<template>
  <label class="wsu-radio">
    <input
      type="radio"
      :name="name"
      :value="value"
      :checked="modelValue === value"
      :disabled="disabled || undefined"
      :aria-invalid="invalid ? 'true' : undefined"
      :aria-describedby="describedBy"
      @change="$emit('update:modelValue', value)"
    />
    <span><slot>{{ label }}</slot></span>
  </label>
</template>
