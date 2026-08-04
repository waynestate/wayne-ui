{{--
    A short list of facts, shown one at a time: an announcement strip rather
    than a marketing carousel.

    Every item is real markup in the response, always; only which one
    data-wsu-rotate-active marks, and therefore which one components.css
    renders at full opacity, ever changes. A screen reader user who reaches
    this control gets the whole list, in document order, whatever happens to
    be showing at that moment, so nothing here depends on catching a phrase
    before it rotates away.

    The pause button is the same WCAG 2.2.2 mechanism <x-wsu::countdown>
    carries, for the same reason: this moves on its own, indefinitely, with
    nothing essential riding on the rotation itself.

    WHY THE ID GOES THROUGH UniqueId: see card.blade.php.
--}}
@props([
    'items' => [],
    'label' => 'Announcements',
    'interval' => 5000,
    'id' => null,
])

@php
    $wsuLabelId = $id ?? app(\WSU\WayneUi\Support\UniqueId::class)->for('rotate-'.\Illuminate\Support\Str::slug((string) $label).'-label');
@endphp

<div {{ $attributes->class('wsu-rotator') }} data-wsu-rotate data-wsu-rotate-interval="{{ (int) $interval }}">
    <p class="wsu-rotator__label" id="{{ $wsuLabelId }}">{{ $label }}</p>
    <ul class="wsu-rotator__list" aria-labelledby="{{ $wsuLabelId }}">
        @foreach ($items as $index => $item)
            <li class="wsu-rotator__item"{!! $index === 0 ? ' data-wsu-rotate-active' : '' !!}>{{ $item }}</li>
        @endforeach
    </ul>
    <button type="button" class="wsu-btn wsu-btn--icon wsu-btn--ghost wsu-rotator__pause" data-wsu-rotate-pause aria-pressed="false">
        <span class="wsu-rotator__pause-state" data-wsu-rotate-pause-state="running">
            <x-wsu::icon name="pause" />
            <span class="wsu-sr-only">Pause {{ \Illuminate\Support\Str::lower($label) }}</span>
        </span>
        <span class="wsu-rotator__pause-state" data-wsu-rotate-pause-state="paused" hidden>
            <x-wsu::icon name="play" />
            <span class="wsu-sr-only">Resume {{ \Illuminate\Support\Str::lower($label) }}</span>
        </span>
    </button>
</div>
