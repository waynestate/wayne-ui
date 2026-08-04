{{--
    A phone body around whatever the slot holds.

    The frame is not decoration the way the browser's toolbar or the
    window's dots are: its shape is what tells a sighted reader the content
    inside is a phone screen rather than a page, the same fact "on your
    phone" would carry in a sentence. Hiding the whole thing with
    aria-hidden, the instinct that is right for the other two frames, would
    remove that fact for anyone not looking at it, so this carries
    role="group" and a label instead. The notch has nothing of its own to
    say and is the one piece that stays aria-hidden.
--}}
@props([
    'label' => 'Phone preview',
    'variant' => '',
])

@php
    $wsuAllowedVariants = ['brand', 'accent', 'success', 'danger'];
    $wsuVariant = in_array($variant, $wsuAllowedVariants, true) ? $variant : '';
@endphp

<div {{ $attributes->class(['wsu-phone', 'wsu-phone--'.$wsuVariant => $wsuVariant]) }} role="group" aria-label="{{ $label }}">
    <span class="wsu-phone__notch" aria-hidden="true"></span>
    <div class="wsu-phone__screen">{{ $slot }}</div>
</div>
