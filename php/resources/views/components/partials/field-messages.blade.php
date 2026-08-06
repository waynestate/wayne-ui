{{--
    A field's error, rendered after the control.

    Error-only now: the hint moved to field-hint.blade.php, included before
    the control, to match packages/vue/src/components/Input.vue's order
    (hint before, error after) rather than Blade's own previous order of
    both after. The name stayed, since every form component already
    `@include`s it and a rename would only be a diff, not a behaviour change.

    The error is text, carries an icon, and is wired to the control through
    aria-describedby, never the red border alone (WCAG 1.4.1, 3.3.1). The id
    here is the one FieldState put into that attribute, so the reference is
    guaranteed to resolve.
--}}
@if ($state->message !== null)
    <p class="wsu-field__error" id="{{ $state->errorId }}">
        <x-wsu::icon name="circle-alert" />
        {{ $state->message }}
    </p>
@endif
