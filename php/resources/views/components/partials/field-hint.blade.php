{{--
    A field's hint, read before the control rather than discovered after it.

    Split out of field-messages.blade.php: Vue's Input.vue puts the hint
    before the control and the error after (`packages/vue/src/components/
    Input.vue`), and Blade rendered both after the control, which meant a
    developer using the guide's own example was told to read the hint after
    they had already typed something wrong. The id here is the one
    FieldState put into the control's aria-describedby, so the reference
    still resolves regardless of where in the markup this partial lands.
--}}
@if (filled($hint ?? null) && $state->hintId)
    <p class="wsu-field__hint" id="{{ $state->hintId }}">{{ $hint }}</p>
@endif
