/**
 * The form set.
 *
 * Two things are being proved here. First, that a field never signals an error
 * with color alone: there is always a message in text, an icon, and
 * `aria-invalid` wired to the control (1.4.1, 3.3.1). Second, that all three
 * shapes Laravel hands a front end are understood, because a form that
 * understands only one shows nothing at all for the other two.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { auditComponent, mountInPage } from './helpers.js'

import Checkbox from '../src/components/Checkbox.vue'
import ErrorSummary from '../src/components/ErrorSummary.vue'
import Input from '../src/components/Input.vue'
import RadioGroup from '../src/components/RadioGroup.vue'
import Select from '../src/components/Select.vue'
import Textarea from '../src/components/Textarea.vue'
import { normalizeErrors, provideFormErrors } from '../src/composables/errors.js'

describe('normalizeErrors', () => {
  it('accepts the Inertia page-prop shape', () => {
    expect(normalizeErrors({ reason: 'Tell us why.' })).toEqual({ reason: 'Tell us why.' })
  })

  it('accepts a Laravel MessageBag and keeps only the first message', () => {
    expect(normalizeErrors({ reason: ['Tell us why.', 'Too short.'] })).toEqual({
      reason: 'Tell us why.',
    })
  })

  it('unwraps a JSON validation envelope', () => {
    expect(normalizeErrors({ errors: { reason: ['Tell us why.'] } })).toEqual({
      reason: 'Tell us why.',
    })
  })

  it('treats a dotted key as a literal field name, not a path', () => {
    expect(normalizeErrors({ 'address.city': 'Required.' })['address.city']).toBe('Required.')
  })

  it('survives null, arrays and empty messages', () => {
    expect(normalizeErrors(null)).toEqual({})
    expect(normalizeErrors([])).toEqual({})
    expect(normalizeErrors({ reason: '' })).toEqual({})
    expect(normalizeErrors({ reason: [] })).toEqual({})
  })
})

describe('Input', () => {
  it('wires the label, hint and control together', () => {
    const field = mountInPage(Input, {
      props: { label: 'Course number', name: 'course', hint: 'For example, MAT 2010', required: true },
    })

    expect(field.classes()).toContain('wsu-field')
    const input = field.find('input')
    expect(input.classes()).toContain('wsu-input')
    expect(field.find('label').attributes('for')).toBe(input.attributes('id'))
    expect(field.find('.wsu-field__hint').attributes('id')).toBe(input.attributes('aria-describedby'))
    // "(required)" as a word — a bare asterisk is announced as "star" or skipped.
    expect(field.find('.wsu-field__required').text()).toBe('(required)')
  })

  it('signals invalidity three ways, never by the border alone', () => {
    const field = mountInPage(Input, {
      props: { label: 'Reason', name: 'reason', error: 'Tell us why you need this override.' },
    })

    const input = field.find('input')
    const error = field.find('.wsu-field__error')

    expect(input.attributes('aria-invalid')).toBe('true')
    expect(error.text()).toContain('Tell us why you need this override.')
    expect(error.find('svg').attributes('aria-hidden')).toBe('true')
    expect(input.attributes('aria-describedby')).toBe(error.attributes('id'))
  })

  it('is silent when there is nothing to describe', () => {
    const field = mountInPage(Input, { props: { label: 'Course number' } })
    // Never aria-describedby="" — a dangling reference is reported as one.
    expect(field.find('input').attributes('aria-describedby')).toBeUndefined()
    expect(field.find('input').attributes('aria-invalid')).toBeUndefined()
  })

  it('finds its own message in an error bag provided by an ancestor', async () => {
    const Form = defineComponent({
      setup() {
        const errors = ref({ reason: ['Tell us why you need this override.'] })
        provideFormErrors(errors)
        return () => h(Input, { label: 'Reason', name: 'reason' })
      },
    })

    const form = mountInPage(Form)
    await nextTick()
    expect(form.find('.wsu-field__error').text()).toContain('Tell us why')
  })

  it('has no accessibility violations, valid or invalid', async () => {
    expect(
      await auditComponent(Input, { props: { label: 'Course number', name: 'course' } }),
    ).toHaveNoViolations()

    expect(
      await auditComponent(Input, {
        props: { label: 'Reason', name: 'reason', error: 'Tell us why.', hint: 'Be specific.' },
      }),
    ).toHaveNoViolations()
  })
})

describe('Textarea', () => {
  it('emits the documented classes and reports its value', async () => {
    const field = mountInPage(Textarea, { props: { label: 'Reason', name: 'reason' } })
    const textarea = field.find('textarea')

    expect(textarea.classes()).toContain('wsu-textarea')
    await textarea.setValue('Prerequisite already met')
    expect(field.emitted('update:modelValue').at(-1)).toEqual(['Prerequisite already met'])
  })

  it('has no accessibility violations', async () => {
    expect(
      await auditComponent(Textarea, { props: { label: 'Reason', name: 'reason', error: 'Required.' } }),
    ).toHaveNoViolations()
  })
})

describe('Select', () => {
  it('renders options and keeps the placeholder unselectable', () => {
    const field = mountInPage(Select, {
      props: {
        label: 'Term',
        name: 'term',
        placeholder: 'Choose a term',
        options: ['Winter 2027', 'Fall 2027'],
      },
    })

    expect(field.find('select').classes()).toContain('wsu-select')
    const options = field.findAll('option')
    expect(options[0].attributes('disabled')).toBeDefined()
    expect(options.map((o) => o.text())).toEqual(['Choose a term', 'Winter 2027', 'Fall 2027'])
  })

  it('accepts value/label pairs', () => {
    const field = mountInPage(Select, {
      props: { label: 'Term', options: [{ value: 'w27', label: 'Winter 2027' }] },
    })
    expect(field.find('option').attributes('value')).toBe('w27')
  })

  it('has no accessibility violations', async () => {
    expect(
      await auditComponent(Select, {
        props: { label: 'Term', name: 'term', options: ['Winter 2027'], error: 'Choose a term.' },
      }),
    ).toHaveNoViolations()
  })
})

describe('Checkbox', () => {
  it('wraps its label so the text is part of the target', async () => {
    const field = mountInPage(Checkbox, { props: { label: 'I have spoken with my advisor' } })
    const label = field.find('label')

    expect(label.classes()).toContain('wsu-checkbox')
    expect(label.find('input[type="checkbox"]').exists()).toBe(true)
    expect(label.text()).toContain('I have spoken with my advisor')

    await field.find('input').setValue(true)
    expect(field.emitted('update:modelValue').at(-1)).toEqual([true])
  })

  it('collects values when bound to an array', async () => {
    const field = mountInPage(Checkbox, {
      props: { label: 'Engineering', value: 'eng', modelValue: ['art'] },
    })
    await field.find('input').setValue(true)
    expect(field.emitted('update:modelValue').at(-1)).toEqual([['art', 'eng']])
  })

  it('has no accessibility violations', async () => {
    expect(
      await auditComponent(Checkbox, { props: { label: 'I agree', name: 'terms', error: 'Required.' } }),
    ).toHaveNoViolations()
  })
})

describe('RadioGroup', () => {
  const props = {
    label: 'Term',
    name: 'term',
    options: [
      { value: 'w27', label: 'Winter 2027' },
      { value: 'f27', label: 'Fall 2027' },
    ],
  }

  it('groups the options under the question with a fieldset and legend', () => {
    const group = mountInPage(RadioGroup, { props })

    expect(group.element.tagName).toBe('FIELDSET')
    expect(group.find('legend').text()).toContain('Term')
    expect(group.findAll('.wsu-radio')).toHaveLength(2)
    expect(group.findAll('input[type="radio"]').every((r) => r.attributes('name') === 'term')).toBe(true)
  })

  it('points every option at the one message for the group', () => {
    const group = mountInPage(RadioGroup, { props: { ...props, error: 'Choose a term.' } })
    const errorId = group.find('.wsu-field__error').attributes('id')

    group.findAll('input[type="radio"]').forEach((radio) => {
      expect(radio.attributes('aria-invalid')).toBe('true')
      expect(radio.attributes('aria-describedby')).toBe(errorId)
    })
  })

  it('reports the chosen value', async () => {
    const group = mountInPage(RadioGroup, { props })
    await group.findAll('input')[1].setValue(true)
    expect(group.emitted('update:modelValue').at(-1)).toEqual(['f27'])
  })

  /**
   * The summary and the group were tested separately for a long time, and both
   * passed while the entry pointed at nothing: the link said `#term` and no
   * element in the document had that id, so following it scrolled and left
   * focus on <body>. Mount the two together and follow the link for real.
   */
  it('answers to the id the error summary links at, and takes focus', () => {
    const page = mountInPage(
      defineComponent({
        render: () => [
          h(ErrorSummary, { errors: { term: 'Choose a term.' } }),
          h(RadioGroup, { ...props, id: 'term' }),
        ],
      }),
    )

    const href = page.find('.wsu-error-summary__list a').attributes('href')
    const target = document.getElementById(href.slice(1))

    expect(target).not.toBeNull()
    // The group, not one of its options: the failure belongs to the question.
    expect(target.tagName).toBe('FIELDSET')

    target.focus()
    expect(document.activeElement).toBe(target)

    // Unmounted explicitly, not left for setup.js's global afterEach: that
    // one only clears document.body.innerHTML and never fires onUnmounted,
    // so the ErrorSummary mounted above would keep its module-scope focus
    // claim forever and demote every summary the rest of this file mounts.
    page.unmount()
  })

  it('has no accessibility violations', async () => {
    expect(
      await auditComponent(RadioGroup, { props: { ...props, error: 'Choose a term.' } }),
    ).toHaveNoViolations()
  })
})

describe('ErrorSummary', () => {
  const errors = {
    reason: ['Tell us why you need this override.'],
    term: 'Choose a term.',
  }

  // ErrorSummary.vue coordinates its instances through module-scope state
  // (see its own header comment), which setup.js's global afterEach never
  // clears: that afterEach only wipes document.body.innerHTML, and never
  // calls a component's onUnmounted. Unmounting every summary made in this
  // describe block, here, is what releases its claim between tests, the same
  // release path a real page relies on when a summary goes away.
  let wrappers = []

  function mountSummary(options = {}) {
    const wrapper = mountInPage(ErrorSummary, options)
    wrappers.push(wrapper)
    return wrapper
  }

  afterEach(() => {
    wrappers.forEach((wrapper) => wrapper.unmount())
    wrappers = []
  })

  it('lists every failure as a link to its field', () => {
    const summary = mountSummary({ props: { errors } })

    expect(summary.classes()).toContain('wsu-error-summary')
    const links = summary.findAll('.wsu-error-summary__list a')
    expect(links.map((a) => a.attributes('href'))).toEqual(['#reason', '#term'])
    expect(links[0].text()).toBe('Tell us why you need this override.')
  })

  it('takes focus on appearance rather than shouting from a live region', async () => {
    const summary = mountSummary({ props: { errors } })
    await nextTick()

    expect(summary.attributes('tabindex')).toBe('-1')
    expect(summary.attributes('role')).toBeUndefined()
    expect(document.activeElement).toBe(summary.element)
  })

  it('becomes a live region when it is told not to steal focus', () => {
    const summary = mountSummary({ props: { errors, autofocus: false } })
    expect(summary.attributes('role')).toBe('alert')
  })

  it('refocuses and announces a resubmission that fails with the exact same errors', async () => {
    const summary = mountSummary({ props: { errors } })
    await nextTick()
    expect(document.activeElement).toBe(summary.element)

    // A disabled submit button, or simply tabbing on, leaves focus nowhere in
    // particular by the time the second response arrives.
    summary.element.blur()
    expect(document.activeElement).toBe(document.body)

    // Laravel and Inertia build a fresh error bag on every failed submission,
    // so the object is new even though nothing about the failure changed.
    await summary.setProps({ errors: { ...errors } })
    await nextTick()

    expect(document.activeElement).toBe(summary.element)
    expect(summary.attributes('role')).toBe('alert')
  })

  it('does not add a live region for a fresh, different set of errors', async () => {
    const summary = mountSummary({ props: { errors } })
    await nextTick()

    await summary.setProps({ errors: { term: 'Choose a term.' } })
    await nextTick()

    expect(document.activeElement).toBe(summary.element)
    expect(summary.attributes('role')).toBeUndefined()
  })

  it('renders nothing when the form is clean', () => {
    expect(mount(ErrorSummary, { props: { errors: {} } }).html()).toBe('<!--v-if-->')
  })

  it('maps field names to ids when they differ', () => {
    const summary = mountSummary({
      props: { errors, idFor: (name) => `form-${name}` },
    })
    expect(summary.find('a').attributes('href')).toBe('#form-reason')
  })

  it('has no accessibility violations', async () => {
    expect(await auditComponent(ErrorSummary, { props: { errors } })).toHaveNoViolations()
  })

  /**
   * The three non-Vue paths get their focus call from
   * `@waynestate/wayne-ui-css/theme`'s `initErrorSummary`, wired into the
   * same `init()` a Blade page rendering a Vue island calls to wire drawers,
   * theme toggles and the rest. If that function also touched a Vue-rendered
   * `.wsu-error-summary`, a page combining both would focus the element
   * twice on every arrival and, on a resubmission, race Vue's own
   * `remountKey` tearing the node down and recreating it. `data-wsu-error-
   * summary="component"` is what stops that, the same mechanism
   * `Carousel.vue` and `Toasts.vue` already use to opt their own regions out
   * of the runtime's equivalent handling.
   */
  it('opts out of the shared runtime, so both never focus it', async () => {
    const summary = mountSummary({ props: { errors } })
    expect(summary.attributes('data-wsu-error-summary')).toBe('component')

    await nextTick()
    expect(document.activeElement).toBe(summary.element)

    // What a Blade page mounting a Vue island calls to wire up the markup
    // Vue just put in the document; see useChromeRuntime.
    const { init } = await import('@waynestate/wayne-ui-css/theme')
    summary.element.blur()
    init(document)

    // The runtime must have left it alone: no second focus call to undo.
    expect(document.activeElement).toBe(document.body)
    expect(summary.element.dataset.wsuErrorSummaryFocused).toBeUndefined()
  })
})
