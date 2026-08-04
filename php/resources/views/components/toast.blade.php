{{--
    One notification, meant to sit inside <x-wsu::toasts>.

    Same division of labour as <x-wsu::alert>: `role` follows severity, danger
    interrupts and everything else waits its turn (WCAG 4.1.3). The dismiss
    button is a real button with a name, not an X glyph on its own (4.1.2).

    WHAT THIS DOES NOT DO YET: the Vue <Toasts> pairs this markup with a
    queue, a setTimeout per toast, and pause on hover and focus, all living in
    packages/vue/src/composables/toasts.js. None of that is in the shared
    runtime a Blade page already loads (packages/css/src/theme.js has no
    toast queue, timer or pause-on-hover-or-focus logic bound to a
    data-wsu-* attribute, the way the drawer and the countdown do). Until it
    is, the dismiss button rendered here has no script wired to it and
    nothing auto-dismisses. See qa/parity/toast-skeleton.md.
--}}
@props([
    'variant' => 'info',
    'title' => null,
    'dismissLabel' => 'Dismiss notification',
])

@php
    $wsuIcons = [
        'info' => 'info',
        'success' => 'circle-check',
        'warning' => 'triangle-alert',
        'danger' => 'circle-alert',
    ];

    $wsuWords = [
        'info' => 'Information',
        'success' => 'Success',
        'warning' => 'Warning',
        'danger' => 'Error',
    ];

    $wsuVariant = array_key_exists($variant, $wsuIcons) ? $variant : 'info';
@endphp

<div {{ $attributes->merge([
    'class' => 'wsu-toast wsu-alert--'.$wsuVariant,
    'role' => $wsuVariant === 'danger' ? 'alert' : 'status',
]) }}>
    <x-wsu::icon :name="$wsuIcons[$wsuVariant]" />
    <div class="wsu-alert__body">
        <span class="wsu-sr-only">{{ $wsuWords[$wsuVariant] }}:</span>
        @if (filled($title))
            <p class="wsu-alert__title">{{ $title }}</p>
        @endif
        {{ $slot }}
    </div>
    <button class="wsu-btn wsu-btn--icon wsu-btn--ghost wsu-btn--sm" type="button">
        <span class="wsu-sr-only">{{ $dismissLabel }}</span>
        <x-wsu::icon name="x" />
    </button>
</div>
