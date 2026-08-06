{{--
    A labelled textarea. Same wiring as form.input, see that file for why the
    ARIA attributes are derived rather than passed.
--}}
@props([
    'name',
    'label' => null,
    'value' => null,
    'rows' => null,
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

    $wsuValue = old($state->name, $value ?? ($slot->isNotEmpty() ? trim((string) $slot) : null));
@endphp

<div class="wsu-field">
    @include('wayne-ui::components.partials.field-label', ['for' => $state->id, 'label' => $label, 'required' => $required])

    @include('wayne-ui::components.partials.field-hint', ['state' => $state, 'hint' => $hint])

    {{-- No `rows` by default: the stylesheet sets a min-block-size in rem, which
         grows with the user's font size where a fixed row count does not. --}}
    <textarea {{ $attributes->class('wsu-textarea') }}
              id="{{ $state->id }}"
              name="{{ $name }}"
              @if ($rows) rows="{{ $rows }}" @endif
              @required($required)
              @if ($state->invalid) aria-invalid="true" @endif
              @if ($state->describedBy()) aria-describedby="{{ $state->describedBy() }}" @endif>{{ $wsuValue }}</textarea>

    @include('wayne-ui::components.partials.field-messages', ['state' => $state])
</div>
