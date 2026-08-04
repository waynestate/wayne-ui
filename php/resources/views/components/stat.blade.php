{{--
    A single figure with its label.

    Label first in the DOM, value second, so a screen reader reads "Credits
    enrolled, 12" rather than "12" followed by a number's worth of guessing.
    The visual order is the same; the CSS does not reverse them, because a
    reading order that disagrees with the visual order is a WCAG 1.3.2 failure.
--}}
@props([
    'label',
    'value' => null,
    'hint' => null,
])

<div {{ $attributes->class('wsu-stat') }}>
    <span class="wsu-stat__label">{{ $label }}</span>
    <span class="wsu-stat__value">{{ $slot->isNotEmpty() ? $slot : $value }}</span>
    @if (filled($hint))
        <span class="wsu-field__hint">{{ $hint }}</span>
    @endif
</div>
