{{--
    A small status pill.

    A badge is nearly always the only thing in its table cell, and its colour is
    nearly always the only thing distinguishing "Open" from "Closed". The text
    inside is therefore not optional. A badge with no label is a coloured dot,
    which is information by colour alone (WCAG 1.4.1).

    `srLabel` adds context a sighted reader gets from the column header but a
    screen reader user, hearing the cell alone, does not.
--}}
@props([
    'variant' => 'neutral',
    'icon' => null,
    'srLabel' => null,
])

@php
    $wsuAllowed = ['neutral', 'brand', 'accent', 'success', 'danger'];
    $wsuVariant = in_array($variant, $wsuAllowed, true) ? $variant : 'neutral';
@endphp

<span {{ $attributes->class(['wsu-badge', 'wsu-badge--'.$wsuVariant]) }}>
    @if (filled($icon))
        <x-wsu::icon :name="$icon" />
    @endif
    @if (filled($srLabel))
        <span class="wsu-sr-only">{{ $srLabel }}</span>
    @endif
    {{ $slot }}
</span>
