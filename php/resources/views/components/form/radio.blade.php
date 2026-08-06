{{--
    A group of radio buttons.

    WHY a group and not a single radio: one radio button on its own is a control
    that can be turned on and never off, which is not a thing anyone wants. The
    unit that makes sense is the choice, so this component is the choice.

    WHY <fieldset> and <legend>: the individual labels say "Winter 2027" and
    "Fall 2027"; only the legend says what is being chosen. Without it a screen
    reader user hears the options and not the question (WCAG 1.3.1, 3.3.2). A
    <div role="radiogroup"> would work too, but a fieldset needs no ARIA to do
    the same job and cannot be got wrong.

    WHY the fieldset carries the id and tabindex="-1": the error summary links
    at the field's id, and for an input or a select that id is on a focusable
    element, so following the link puts the keyboard on the thing that failed.
    A fieldset is not focusable, so without the negative tabindex the link
    scrolls the group into view and leaves focus at the top of the document,
    which helps a sighted mouse user and nobody else (2.4.3, 3.3.1). The group
    is the right landing place rather than the first option, because the failure
    is "you did not answer" and focusing the fieldset announces the question.
    Same reasoning as <main> and the sidebar, which take a negative tabindex so
    the skip link can move focus and not just the scroll position.
--}}
@props([
    'name',
    'label' => null,
    'options' => [],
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

    $wsuSelected = old($state->name, $value);

    // See WSU\WayneUi\Support\Options for why this is decided once for the
    // whole array rather than per pair.
    $wsuOptions = \WSU\WayneUi\Support\Options::map($options);
@endphp

<fieldset {{ $attributes->class('wsu-field') }}
          id="{{ $state->id }}"
          tabindex="-1"
          @if ($state->invalid) aria-invalid="true" @endif
          @if ($state->describedBy()) aria-describedby="{{ $state->describedBy() }}" @endif>
    @if (filled($label))
        <legend class="wsu-field__label">{{ $label }}@if ($required)
                <span class="wsu-field__required">(required)</span>
            @endif</legend>
    @endif

    @include('wayne-ui::components.partials.field-hint', ['state' => $state, 'hint' => $hint])

    @foreach ($wsuOptions as ['value' => $wsuValue, 'label' => $wsuLabel])
        {{-- Two options that slug to the same thing (`Yes!` and `Yes?`, `yes`
             and `Yes`) would otherwise derive the same id, and both labels
             would point at whichever input rendered first. See
             WSU\WayneUi\Support\UniqueId. --}}
        @php $wsuOptionId = app(\WSU\WayneUi\Support\UniqueId::class)->for($state->id.'-'.\Illuminate\Support\Str::slug($wsuValue)); @endphp
        <label class="wsu-radio" for="{{ $wsuOptionId }}">
            <input type="radio"
                   id="{{ $wsuOptionId }}"
                   name="{{ $name }}"
                   value="{{ $wsuValue }}"
                   @checked($wsuValue === (string) $wsuSelected)
                   @required($required)>
            <span>{{ $wsuLabel }}</span>
        </label>
    @endforeach

    {{ $slot }}

    @include('wayne-ui::components.partials.field-messages', ['state' => $state])
</fieldset>
