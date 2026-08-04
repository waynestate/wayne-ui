{{--
    A set of disclosures, each a native <details>.

    The browser already maintains the open state and exposes <summary> as a
    button with aria-expanded derived from [open], so this carries no script
    and no data-wsu-* hook on any of the four paths. Content for each item
    comes from the slot named after its id, read back through
    $__laravel_slots the same way <x-wsu::tabs> does, so the id can be any
    string the items array uses.

    Uncontrolled by design: `open` on an item only sets its initial state,
    the same as the native attribute.
--}}
@props([
    'items' => [],
])

@php
    $wsuItems = collect($items)->filter()->values();
@endphp

<div {{ $attributes->class('wsu-accordion') }}>
    @foreach ($wsuItems as $wsuItem)
        @php $wsuId = $wsuItem['id'] ?? $loop->index; @endphp
        <details class="wsu-accordion__item" @if ($wsuItem['open'] ?? false) open @endif>
            <summary class="wsu-accordion__summary">
                {{ $wsuItem['summary'] ?? '' }}
                <x-wsu::icon name="chevron-down" class="wsu-accordion__icon" />
            </summary>
            <div class="wsu-accordion__panel">{{ $__laravel_slots[$wsuId] ?? '' }}</div>
        </details>
    @endforeach
</div>
