{{--
    A field's <label>.

    "(required)" as a word rather than a bare asterisk: a `*` is announced as
    "star" by some screen readers and skipped entirely by others, so the one
    piece of information the marker exists to convey is the one it fails to
    convey (WCAG 3.3.2).
--}}
@if (filled($label ?? null))
    <label class="wsu-field__label" for="{{ $for }}">{{ $label }}@if ($required ?? false)
            <span class="wsu-field__required">(required)</span>
        @endif</label>
@endif
