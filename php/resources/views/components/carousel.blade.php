{{--
    A set of slides, moved between with Previous, Next or a row of dots.

    The dots are <x-wsu::tabs> under a different name: role="tablist", a
    roving tabindex, Left/Right/Home/End. `data-wsu-carousel` hands that
    keyboard pattern to the same `selectTab()` the tab set uses in
    packages/css/src/theme.js, so a dot, an arrow key on a dot, and a press of
    Previous or Next all keep aria-selected, tabindex and hidden in agreement.
    Content for each slide comes from a slot named after its id, read back
    through $__laravel_slots the same way <x-wsu::accordion> does.

    It never advances on its own. WCAG 2.2.2 requires a way to pause anything
    that moves without being asked; a carousel that only moves because someone
    pressed something does not trigger that, so this carries no autoplay and
    no pause button to go with one. <x-wsu::text-rotate> is the component for
    content that should rotate unattended, and it carries the pause control
    that decision requires.

    `wsu-carousel__status` is where that same script announces the slide
    Previous and Next just moved to: those two buttons keep focus on
    themselves rather than moving it to a dot, so without this a screen
    reader user who presses one hears nothing change. It renders empty and is
    filled only once a control here is used, never turned into the live
    region itself, which would announce on every autoplay tick if this
    carousel ever grew one.
--}}
@props([
    'slides' => [],
    'label' => null,
])

@php
    if (! filled($label)) {
        throw new InvalidArgumentException(
            'A <x-wsu::carousel> must be given a `label`, or the region it announces has no name.'
        );
    }

    $wsuSlides = collect($slides)->filter()->values();
    $wsuSelectedIndex = 0;
@endphp

<div {{ $attributes->class('wsu-carousel') }} data-wsu-carousel role="region" aria-roledescription="carousel" aria-label="{{ $label }}">
    <div class="wsu-carousel__slides">
        @foreach ($wsuSlides as $wsuIndex => $wsuSlide)
            @php $wsuId = $wsuSlide['id'] ?? $wsuIndex; @endphp
            <div class="wsu-carousel__slide"
                 role="tabpanel"
                 aria-roledescription="slide"
                 id="carousel-panel-{{ $wsuId }}"
                 aria-labelledby="carousel-tab-{{ $wsuId }}"
                 tabindex="0"
                 @unless ($wsuIndex === $wsuSelectedIndex) hidden @endunless>{{ $__laravel_slots[$wsuId] ?? '' }}</div>
        @endforeach
    </div>

    <p class="wsu-carousel__status wsu-sr-only" role="status" data-wsu-carousel-status></p>

    <div class="wsu-carousel__controls">
        <button type="button" class="wsu-carousel__prev" aria-label="Previous slide">
            <x-wsu::icon name="chevron-left" />
        </button>

        <div class="wsu-carousel__dots" role="tablist" aria-label="Slides in {{ $label }}">
            @foreach ($wsuSlides as $wsuIndex => $wsuSlide)
                @php $wsuId = $wsuSlide['id'] ?? $wsuIndex; @endphp
                <button class="wsu-carousel__tab"
                        type="button"
                        role="tab"
                        id="carousel-tab-{{ $wsuId }}"
                        aria-controls="carousel-panel-{{ $wsuId }}"
                        aria-selected="{{ $wsuIndex === $wsuSelectedIndex ? 'true' : 'false' }}"
                        tabindex="{{ $wsuIndex === $wsuSelectedIndex ? '0' : '-1' }}">
                    <span class="wsu-sr-only">Slide {{ $wsuIndex + 1 }}: {{ $wsuSlide['label'] ?? '' }}</span>
                </button>
            @endforeach
        </div>

        <button type="button" class="wsu-carousel__next" aria-label="Next slide">
            <x-wsu::icon name="chevron-right" />
        </button>
    </div>
</div>
