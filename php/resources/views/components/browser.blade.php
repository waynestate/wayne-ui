{{--
    A browser window around whatever the slot holds: a page, a screenshot, a
    live embed.

    The whole toolbar is aria-hidden. Real toolbar chrome names something, a
    site, a security state; this one only draws the shape of one, and the
    text in the address bar is illustration rather than a place anybody is
    going. Hiding it costs nothing, because the slot content is what a reader
    came for and it is never touched by this.
--}}
@props([
    'url' => '',
    'bordered' => false,
    'variant' => '',
])

@php
    $wsuAllowedVariants = ['brand', 'accent', 'success', 'danger'];
    $wsuVariant = in_array($variant, $wsuAllowedVariants, true) ? $variant : '';
@endphp

<div {{ $attributes->class(['wsu-browser', 'wsu-browser--bordered' => $bordered, 'wsu-browser--'.$wsuVariant => $wsuVariant]) }}>
    <div class="wsu-browser__bar" aria-hidden="true">
        <span class="wsu-browser__dots"></span>
        @if (filled($url))
            <span class="wsu-browser__url">{{ $url }}</span>
        @endif
    </div>
    <div class="wsu-browser__content">{{ $slot }}</div>
</div>
