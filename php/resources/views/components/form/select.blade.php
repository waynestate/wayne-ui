{{--
    A labelled select.

    WHY there is no "please choose" option by default: an empty first option that
    is also a valid selection is how a required select silently submits nothing.
    Pass `placeholder` to get one, and it is rendered disabled so it cannot be
    chosen back into.

    `options` accepts either a list (value used as both value and label) or a map
    of value => label, because both are what a controller naturally has.
--}}
@props([
    'name',
    'label' => null,
    'options' => [],
    'value' => null,
    'placeholder' => null,
    'hint' => null,
    'error' => null,
    'required' => false,
    'multiple' => false,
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

    $wsuSelected = old($state->name, $value);
    $wsuSelected = is_array($wsuSelected) ? $wsuSelected : [$wsuSelected];

    // See WSU\WayneUi\Support\Options for why this is decided once for the
    // whole array rather than per pair.
    $wsuOptions = \WSU\WayneUi\Support\Options::map($options);
@endphp

<div class="wsu-field">
    @include('wayne-ui::components.partials.field-label', ['for' => $state->id, 'label' => $label, 'required' => $required])

    @include('wayne-ui::components.partials.field-hint', ['state' => $state, 'hint' => $hint])

    <select {{ $attributes->class('wsu-select') }}
            id="{{ $state->id }}"
            name="{{ $name }}{{ $multiple ? '[]' : '' }}"
            @if ($multiple) multiple @endif
            @required($required)
            @if ($state->invalid) aria-invalid="true" @endif
            @if ($state->describedBy()) aria-describedby="{{ $state->describedBy() }}" @endif>

        @if (filled($placeholder))
            <option value="" disabled @selected(collect($wsuSelected)->filter()->isEmpty())>{{ $placeholder }}</option>
        @endif

        @foreach ($wsuOptions as ['value' => $wsuValue, 'label' => $wsuLabel])
            <option value="{{ $wsuValue }}" @selected(in_array($wsuValue, array_map('strval', array_filter($wsuSelected, 'is_scalar')), true))>{{ $wsuLabel }}</option>
        @endforeach

        {{ $slot }}
    </select>

    @include('wayne-ui::components.partials.field-messages', ['state' => $state])
</div>
