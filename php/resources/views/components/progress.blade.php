{{--
    A determinate progress bar.

    <progress> already tells assistive technology its role and current value;
    what it cannot supply on its own is what the number means, so `label` is
    required and its absence throws rather than rendering an unnamed bar
    (WCAG 4.1.2).

    Leave `value` out for an indeterminate bar, for a wait whose length
    nobody knows yet.
--}}
@props([
    'value' => null,
    'max' => 100,
    'label' => null,
    'variant' => 'brand',
])

@php
    if (! filled($label)) {
        throw new InvalidArgumentException(
            'A <x-wsu::progress> must be given a `label`, or it renders as an unnamed control (WCAG 4.1.2).'
        );
    }

    $wsuAllowed = ['brand', 'accent', 'success', 'danger'];
    $wsuVariant = in_array($variant, $wsuAllowed, true) ? $variant : 'brand';
@endphp

<progress
    {{ $attributes->class(['wsu-progress', 'wsu-progress--'.$wsuVariant]) }}
    @if (! is_null($value)) value="{{ $value }}" @endif
    max="{{ $max }}"
    aria-label="{{ $label }}"
>{{ $value }}%</progress>
