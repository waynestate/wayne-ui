{{--
    A checkbox with its label.

    The <input> is inside the <label>, so the whole row is a click target rather
    than just the 20px box, which matters for WCAG 2.5.8 and matters more for
    anyone using a touch screen or a head pointer.

    WHY the hidden "0" input: an unchecked checkbox submits nothing at all, so a
    form that unchecks a box sends no key for it and `$request->boolean('x')` on
    the server cannot tell "unchecked" from "field absent". The paired hidden
    field makes the off state explicit. Pass `:false-value="null"` to opt out.
--}}
@props([
    'name',
    'label' => null,
    'value' => '1',
    'falseValue' => '0',
    'checked' => null,
    'hint' => null,
    'error' => null,
    'required' => false,
    'id' => null,
    'bag' => 'default',
])

@php
    $state = \WSU\WayneUi\Support\FieldState::resolve(
        name: $name,
        id: $id,
        hint: $hint,
        error: $error,
        errors: $errors ?? null,
        bag: $bag,
    );

    $wsuChecked = (bool) old($state->name, $checked);
@endphp

<div class="wsu-field">
    @if ($falseValue !== null)
        <input type="hidden" name="{{ $name }}" value="{{ $falseValue }}">
    @endif

    <label class="wsu-checkbox" for="{{ $state->id }}">
        <input type="checkbox"
               {{ $attributes }}
               id="{{ $state->id }}"
               name="{{ $name }}"
               value="{{ $value }}"
               @checked($wsuChecked)
               @required($required)
               @if ($state->invalid) aria-invalid="true" @endif
               @if ($state->describedBy()) aria-describedby="{{ $state->describedBy() }}" @endif>
        <span>{{ $slot->isNotEmpty() ? $slot : $label }}@if ($required)
                <span class="wsu-field__required">(required)</span>
            @endif</span>
    </label>

    {{-- After the control, not before: unlike a text field there is nothing to
         read ahead of typing, and the label already sits on the toggle itself.
         Matches packages/vue/src/components/Checkbox.vue's order. --}}
    @include('wayne-ui::components.partials.field-hint', ['state' => $state, 'hint' => $hint])

    @include('wayne-ui::components.partials.field-messages', ['state' => $state])
</div>
