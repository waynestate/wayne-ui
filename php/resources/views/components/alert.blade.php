{{--
    A status message.

    WHY every variant carries an icon and a title: status conveyed only by a
    green or red background is invisible to anyone who cannot distinguish the
    hues (WCAG 1.4.1). The icon differs per variant and the title says the same
    thing in words, so the meaning survives without colour.

    WHY role="status" by default and not role="alert": an alert interrupts
    whatever the screen reader is currently saying. That is right for "your
    session expires in one minute" and wrong for the four notices a dashboard
    renders on load. Pass `assertive` for the rare case that earns it.
--}}
@props([
    'variant' => 'info',
    'title' => null,
    'icon' => null,
    'assertive' => false,
])

@php
    $wsuIcons = [
        'info' => 'info',
        'success' => 'circle-check',
        'warning' => 'triangle-alert',
        'danger' => 'circle-alert',
    ];

    $wsuVariant = array_key_exists($variant, $wsuIcons) ? $variant : 'info';
    $wsuIcon = $icon ?? $wsuIcons[$wsuVariant];
@endphp

{{-- One merge rather than ->class()->merge(): chaining them puts the role
     before the class in the output, which is harmless but makes the rendered
     markup differ from the static examples for no reason. --}}
<div {{ $attributes->merge([
    'class' => 'wsu-alert wsu-alert--'.$wsuVariant,
    'role' => $assertive ? 'alert' : 'status',
]) }}>
    <x-wsu::icon :name="$wsuIcon" />
    <div class="wsu-alert__body">
        @if (filled($title))
            <p class="wsu-alert__title">{{ $title }}</p>
        @endif
        {{ $slot }}
    </div>
</div>
