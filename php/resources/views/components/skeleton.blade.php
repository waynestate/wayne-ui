{{--
    A loading placeholder shape. Decoration only.

    The shape itself is aria-hidden: a screen reader has nothing useful to
    say about a grey rectangle, and announcing one per placeholder turns a
    loading table into forty announcements. A single, visually hidden
    role="status" span carries the announcement once for the whole group. Set
    `label` to an empty string on every skeleton after the first in a group.

    The pulse animation is collapsed to near-instant by the global
    prefers-reduced-motion rule in base.css, so it needs no handling here.
--}}
@props([
    'width' => '100%',
    'height' => '1rem',
    'label' => 'Loading',
])

<span {{ $attributes->class(['wsu-skeleton']) }} aria-hidden="true" style="display:block;inline-size:{{ $width }};block-size:{{ $height }}"></span>
@if (filled($label))
    <span class="wsu-sr-only" role="status">{{ $label }}</span>
@endif
