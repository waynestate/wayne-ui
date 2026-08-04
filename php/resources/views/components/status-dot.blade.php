{{--
    A coloured dot with a text label beside it.

    The same division of labour as x-wsu::badge: the word is the status, the
    colour only reinforces it (1.4.1). The dot is generated markup, not a
    slot, so there is no way to render one with no label beside it.
--}}
@props([
    'variant' => 'neutral',
])

@php
    $wsuAllowed = ['neutral', 'brand', 'accent', 'success', 'danger'];
    $wsuVariant = in_array($variant, $wsuAllowed, true) ? $variant : 'neutral';
@endphp

<span {{ $attributes->class(['wsu-status-dot', 'wsu-status-dot--'.$wsuVariant]) }}>
    <span class="wsu-status-dot__dot" aria-hidden="true"></span>
    {{ $slot }}
</span>
