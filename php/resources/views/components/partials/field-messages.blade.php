{{--
    A field's hint and error, in the order they are announced.

    The error is text, carries an icon, and is wired to the control through
    aria-describedby, never the red border alone (WCAG 1.4.1, 3.3.1). The ids
    here are the ones FieldState put into that attribute, so the reference is
    guaranteed to resolve.
--}}
@if (filled($hint ?? null) && $state->hintId)
    <p class="wsu-field__hint" id="{{ $state->hintId }}">{{ $hint }}</p>
@endif

@if ($state->message !== null)
    <p class="wsu-field__error" id="{{ $state->errorId }}">
        <x-wsu::icon name="circle-alert" />
        {{ $state->message }}
    </p>
@endif
