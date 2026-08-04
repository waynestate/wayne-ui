{{--
    An in-progress marker with a text label beside it.

    Same division of labour as x-wsu::status-dot: the spinner is decorative
    and aria-hidden, the word is what tells anyone, sighted or not, what is
    happening (1.4.1). role="status" makes the whole thing a polite live
    region, so replacing the label is announced without moving focus.
--}}
@props([
    'label' => null,
    'variant' => 'brand',
])

@php
    if (! filled($label)) {
        throw new InvalidArgumentException(
            'A <x-wsu::loading> must be given a `label`, or it renders as an unnamed control (WCAG 4.1.2).'
        );
    }

    $wsuAllowed = ['brand', 'accent', 'success', 'danger'];
    $wsuVariant = in_array($variant, $wsuAllowed, true) ? $variant : 'brand';
@endphp

<span {{ $attributes->class(['wsu-loading', 'wsu-loading--'.$wsuVariant]) }} role="status">
    <span class="wsu-loading__spinner" aria-hidden="true"></span>
    {{ $label }}
</span>
