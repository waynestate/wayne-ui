{{--
    A block of code with a button that copies it.

    The copy button carries no script of its own: data-wsu-codeblock and
    data-wsu-codeblock-copy are read by the shared runtime in
    @waynestate/wayne-ui-css/theme, loaded directly on this path, so the
    clipboard behaviour is one implementation rather than four.

    The three results are real elements, shown and hidden with the hidden
    attribute rather than written in by script, so the DOM shows the same
    state a screen reader is told about. The button sits above the code, in
    normal flow, so nothing about its width can ever land on a line of code.

    <pre> carries tabindex="0" and role="region", the same pairing the table
    scroll wrapper uses: a line of code longer than the box scrolls
    horizontally, and a scrollable region with nothing focusable inside it is
    otherwise unreachable by keyboard.
--}}
@props([
    'code' => '',
    'lang' => '',
    'label' => 'code',
])

<div {{ $attributes->class(['wsu-codeblock']) }} data-wsu-codeblock data-wsu-codeblock-label="{{ $label }}">
    <div class="wsu-codeblock__head">
        @if (filled($lang))
            <span class="wsu-codeblock__lang">{{ $lang }}</span>
        @endif
        <button class="wsu-btn wsu-btn--outline wsu-btn--sm wsu-codeblock__copy" type="button" data-wsu-codeblock-copy>
            <span class="wsu-codeblock__copy-state" data-wsu-codeblock-state="idle">
                <x-wsu::icon name="copy" />
                Copy
            </span>
            <span class="wsu-codeblock__copy-state" data-wsu-codeblock-state="copied" hidden>
                <x-wsu::icon name="check" />
                Copied
            </span>
            <span class="wsu-codeblock__copy-state" data-wsu-codeblock-state="failed" hidden>
                <x-wsu::icon name="circle-alert" />
                Press Control or Command C
            </span>
            <span class="wsu-sr-only">the {{ $label }}</span>
        </button>
    </div>

    <p class="wsu-codeblock__status wsu-sr-only" role="status" data-wsu-codeblock-status></p>

    <pre class="wsu-codeblock__pre" tabindex="0" role="region" aria-label="{{ $label }}"><code class="wsu-codeblock__code">{{ $code }}</code></pre>
</div>
