{{--
    A labelled text input, wired to Laravel's error bag.

    Everything that makes this accessible is derived rather than asked for: the
    id from the name, `aria-describedby` from whichever of the hint and the error
    exist, `aria-invalid` from whether there is a message. A developer who passes
    a name and a label gets a conformant field; there is no correct-usage
    incantation to remember and therefore none to forget.

    The value falls back to `old()`, so a failed validation redisplays what was
    typed. Losing a user's input on a validation error is a real accessibility
    problem as well as a rude one: WCAG 3.3.4 exists because re-typing a long
    form is hardest for exactly the people who find typing hardest.
--}}
@props([
    'name',
    'label' => null,
    'type' => 'text',
    'value' => null,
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

    $wsuValue = old($state->name, $value);
@endphp

<div class="wsu-field">
    @include('wayne-ui::components.partials.field-label', ['for' => $state->id, 'label' => $label, 'required' => $required])

    {{-- Above the control, so it is read before the user starts typing rather
         than discovered afterwards. Matches packages/vue/src/components/Input.vue. --}}
    @include('wayne-ui::components.partials.field-hint', ['state' => $state, 'hint' => $hint])

    <input {{ $attributes->class('wsu-input') }}
           type="{{ $type }}"
           id="{{ $state->id }}"
           name="{{ $name }}"
           value="{{ $wsuValue }}"
           @required($required)
           @if ($state->invalid) aria-invalid="true" @endif
           @if ($state->describedBy()) aria-describedby="{{ $state->describedBy() }}" @endif>

    @include('wayne-ui::components.partials.field-messages', ['state' => $state])
</div>
