{{--
    A count to a fixed moment: a registration deadline, an application
    closing.

    The digits are cosmetic; the <time> beside the label is what a screen
    reader user needs, labelled by that sentence and read on request rather
    than announced on every tick, because a live region repeating itself
    every second would drown out the rest of the page. data-wsu-countdown
    hands the ticking to the shared runtime, so the behaviour is one
    implementation rather than four.

    The pause button is the WCAG 2.2.2 mechanism for a display that moves on
    its own for more than five seconds with nothing essential about that
    movement: it freezes the digits and the <time> text, never the target
    moment itself, which keeps arriving on schedule either way.

    WHY THE ID GOES THROUGH UniqueId: see card.blade.php. Two countdowns
    labelled the same thing would otherwise derive the same id, and the
    second one's aria-labelledby would resolve to the first one's sentence.
--}}
@props([
    'target' => null,
    'label' => 'Time remaining',
    'subject' => 'Time',
    'id' => null,
])

@php
    if (! filled($target)) {
        throw new InvalidArgumentException(
            'A <x-wsu::countdown> must be given a `target`, the ISO 8601 moment it counts down to.'
        );
    }

    $wsuLabelId = $id ?? app(\WSU\WayneUi\Support\UniqueId::class)->for('countdown-'.\Illuminate\Support\Str::slug((string) $label).'-label');
@endphp

<div {{ $attributes->class('wsu-countdown') }} data-wsu-countdown data-wsu-countdown-target="{{ $target }}" data-wsu-countdown-label="{{ $subject }}">
    <p class="wsu-countdown__label" id="{{ $wsuLabelId }}">{{ $label }}</p>
    <time class="wsu-countdown__value" role="timer" aria-live="off" aria-labelledby="{{ $wsuLabelId }}" data-wsu-countdown-time datetime="P0DT0H0M0S">
        <span class="wsu-countdown__segment"><span class="wsu-countdown__number" data-wsu-countdown-days>00</span><span class="wsu-countdown__unit">days</span></span>
        <span class="wsu-countdown__segment"><span class="wsu-countdown__number" data-wsu-countdown-hours>00</span><span class="wsu-countdown__unit">hours</span></span>
        <span class="wsu-countdown__segment"><span class="wsu-countdown__number" data-wsu-countdown-minutes>00</span><span class="wsu-countdown__unit">minutes</span></span>
        <span class="wsu-countdown__segment"><span class="wsu-countdown__number" data-wsu-countdown-seconds>00</span><span class="wsu-countdown__unit">seconds</span></span>
    </time>
    <button type="button" class="wsu-btn wsu-btn--outline wsu-btn--sm wsu-countdown__pause" data-wsu-countdown-pause aria-pressed="false">
        <span class="wsu-countdown__pause-state" data-wsu-countdown-pause-state="running">
            <x-wsu::icon name="pause" />
            Pause
        </span>
        <span class="wsu-countdown__pause-state" data-wsu-countdown-pause-state="paused" hidden>
            <x-wsu::icon name="play" />
            Resume
        </span>
    </button>
    <p class="wsu-countdown__status wsu-sr-only" role="status" data-wsu-countdown-status></p>
</div>
