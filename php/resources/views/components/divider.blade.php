{{--
    A rule between blocks of content, with an optional label.

    role="separator" rather than <hr>: <hr> cannot contain the label, so a
    divider reading "OR" between two sign-in paths would have to paint the
    word as a pseudo-element, which puts it in front of sighted users and
    nowhere in the accessibility tree. The label is the real slot content.
--}}
@props([
    'vertical' => false,
])

<div
    {{ $attributes->class(['wsu-divider', 'wsu-divider--vertical' => $vertical]) }}
    role="separator"
    @if ($vertical) aria-orientation="vertical" @endif
>{{ $slot }}</div>
