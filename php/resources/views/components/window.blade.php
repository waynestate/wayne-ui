{{--
    A generic window frame around whatever the slot holds.

    The dots are decoration the same way the browser's toolbar is, and carry
    aria-hidden for the same reason. The title is not: unlike a browser's
    address bar, a window's title can genuinely say what is inside, a
    filename, a session name, so it renders as real text and stays in
    reading order rather than being hidden with the dots beside it.
--}}
@props([
    'title' => '',
    'bordered' => false,
    'variant' => '',
])

@php
    $wsuAllowedVariants = ['brand', 'accent', 'success', 'danger'];
    $wsuVariant = in_array($variant, $wsuAllowedVariants, true) ? $variant : '';
@endphp

<div {{ $attributes->class(['wsu-window', 'wsu-window--bordered' => $bordered, 'wsu-window--'.$wsuVariant => $wsuVariant]) }}>
    <div class="wsu-window__bar">
        <span class="wsu-window__dots" aria-hidden="true"></span>
        @if (filled($title))
            <span class="wsu-window__title">{{ $title }}</span>
        @endif
    </div>
    <div class="wsu-window__content">{{ $slot }}</div>
</div>
