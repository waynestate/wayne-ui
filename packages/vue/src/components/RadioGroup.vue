<script setup>
/**
 * A set of radios with the question attached to it.
 *
 * <fieldset> and <legend>, not a <div> and a <p>. It is the only construct that
 * tells assistive technology "these controls answer this question", and it is
 * what makes each option announce as "Winter 2027, radio button, 1 of 3" under
 * the group's name rather than as three unrelated controls.
 *
 * One error message for the group, referenced from every input, because the
 * failure is "you did not answer", not a fault of any single option.
 *
 * The `id` sits on the <fieldset>, with `tabindex="-1"` beside it. An error
 * summary links at the field's id, and for every other control that id is on a
 * natively focusable element, so the jump lands the keyboard where the problem
 * is. A fieldset is not focusable, so without the tabindex the link scrolls the
 * group into view and leaves focus on <body>, which is a dead link for anyone
 * who cannot see where the page moved to (2.4.3, 3.3.1). The group is also the
 * right place to land: the failure belongs to the question, and focusing it
 * announces the legend rather than one arbitrary option. It is the same reason
 * <main> and the sidebar carry a negative tabindex for the skip link.
 *
 * `.wsu-field` sits on the <fieldset> rather than on a <div> inside it. The
 * markup contract records that class's tag as `div` only because neither
 * canonical template contains a radio group; the class is a flex column either
 * way, and a wrapper would put the <legend> outside it.
 */
import Icon from './Icon.vue'
import Radio from './Radio.vue'
import { fieldProps, useField } from '../composables/field.js'

const props = defineProps({
  ...fieldProps,
  modelValue: { type: [String, Number, Boolean], default: '' },
  /** `[{ value, label }]`, or plain strings. */
  options: { type: Array, default: () => [] },
})

defineEmits(['update:modelValue'])

const { id, hintId, errorId, error, describedBy } = useField(props)

const valueOf = (option) => (typeof option === 'object' ? option.value : option)
const labelOf = (option) => (typeof option === 'object' ? option.label : option)
</script>

<template>
  <fieldset :id="id" class="wsu-field" tabindex="-1">
    <legend class="wsu-field__label">
      {{ label }}
      <span v-if="required" class="wsu-field__required">(required)</span>
    </legend>

    <p v-if="hint" :id="hintId" class="wsu-field__hint">{{ hint }}</p>

    <slot>
      <Radio
        v-for="option in options"
        :key="valueOf(option)"
        :model-value="modelValue"
        :value="valueOf(option)"
        :label="labelOf(option)"
        :name="name || id"
        :disabled="disabled"
        :invalid="!!error"
        :described-by="describedBy"
        @update:model-value="$emit('update:modelValue', $event)"
      />
    </slot>

    <p v-if="error" :id="errorId" class="wsu-field__error">
      <Icon name="circle-alert" />
      {{ error }}
    </p>
  </fieldset>
</template>
