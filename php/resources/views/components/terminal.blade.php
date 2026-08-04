{{--
    A recorded terminal session: what running something looked like, not code
    to take away.

    x-wsu::code-block already owns presenting code somebody is meant to copy,
    with a language label and a copy button. This is for the opposite case, a
    transcript, so it carries neither: offering to copy a screenshot of a
    terminal would claim the lines are something they are not.

    Each line's prompt is illustration rather than content, the same relation
    the timeline's marker has to its entry, so it is aria-hidden and marked
    unselectable in the stylesheet. The line's own text carries everything a
    reader needs and is never touched by that.

    Built with a raw string rather than @foreach: <pre> preserves whitespace,
    and the newlines Blade would otherwise leave between iterations are real
    text nodes inside it, copied along with the lines they sit between.
--}}
@props([
    'lines' => [],
    'label' => 'terminal output',
    'nowrap' => false,
    'variant' => '',
])

@php
    $wsuAllowedVariants = ['brand', 'accent', 'success', 'danger'];
    $wsuVariant = in_array($variant, $wsuAllowedVariants, true) ? $variant : '';

    $wsuLines = collect($lines)->map(function (array $wsuLine) {
        $wsuPrompt = filled($wsuLine['prompt'] ?? null)
            ? '<span class="wsu-terminal__prompt" aria-hidden="true">'.e($wsuLine['prompt']).'</span>'
            : '';
        $wsuLineClass = ! empty($wsuLine['highlight'])
            ? 'wsu-terminal__line wsu-terminal__line--highlight'
            : 'wsu-terminal__line';

        return '<code class="'.$wsuLineClass.'">'.$wsuPrompt.e($wsuLine['text'] ?? '').'</code>';
    })->implode('');
@endphp
<pre {{ $attributes->class(['wsu-terminal', 'wsu-terminal--nowrap' => $nowrap, 'wsu-terminal--'.$wsuVariant => $wsuVariant]) }} tabindex="0" role="region" aria-label="{{ $label }}">{!! $wsuLines !!}</pre>
