{{--
    A button, or a link that looks like one.

    WHY the element changes with `href`: a control that navigates must be an
    <a>, and a control that acts must be a <button>. Styling one to look like the
    other is fine; using one where the other belongs breaks middle-click, "open
    in new tab", the screen reader's list of links, and the difference between
    Enter and Space. 1.x shipped `<a class="btn" href="#" onclick=…>` throughout.

    WHY `type="button"` is the default: an unqualified <button> inside a <form>
    is a submit button. Every "Cancel" that silently submits the form it was
    meant to abandon is this defect.

    Icon-only buttons require `label`, and the component says so loudly rather
    than rendering an unnamed control that a screen reader announces as "button".
--}}
@props([
    'variant' => 'ghost',
    'size' => null,
    'href' => null,
    'icon' => null,
    'iconAfter' => null,
    'iconOnly' => false,
    'label' => null,
    'type' => 'button',
    'disabled' => false,
])

@php
    $wsuAllowed = ['primary', 'accent', 'outline', 'ghost', 'danger'];
    $wsuVariant = in_array($variant, $wsuAllowed, true) ? $variant : 'ghost';

    $wsuClasses = [
        'wsu-btn',
        'wsu-btn--'.$wsuVariant,
        'wsu-btn--sm' => $size === 'sm',
        'wsu-btn--lg' => $size === 'lg',
        'wsu-btn--icon' => (bool) $iconOnly,
    ];

    if ($iconOnly && ! filled($label)) {
        throw new InvalidArgumentException(
            'An icon-only <x-wsu::button> must be given a `label`, or it renders as an unnamed control (WCAG 4.1.2).'
        );
    }
@endphp

@if (filled($href))
    {{-- A disabled link is not a thing in HTML; aria-disabled plus removing the
         href is the closest honest equivalent. --}}
    <a {{ $attributes->class($wsuClasses) }}
       @if (! $disabled) href="{{ $href }}" @else aria-disabled="true" @endif>
        @if (filled($label))<span class="wsu-sr-only">{{ $label }}</span>@endif
        @if (filled($icon))<x-wsu::icon :name="$icon" />@endif
        {{ $slot }}
        @if (filled($iconAfter))<x-wsu::icon :name="$iconAfter" />@endif
    </a>
@else
    <button {{ $attributes->class($wsuClasses) }} type="{{ $type }}" @disabled($disabled)>
        @if (filled($label))<span class="wsu-sr-only">{{ $label }}</span>@endif
        @if (filled($icon))<x-wsu::icon :name="$icon" />@endif
        {{ $slot }}
        @if (filled($iconAfter))<x-wsu::icon :name="$iconAfter" />@endif
    </button>
@endif
