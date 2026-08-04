{{--
    Non-production indicator.

    WHY the words matter more than the colour: WayneUI 1.x signalled a
    non-production environment by turning the whole navigation bar maroon -
    information conveyed by colour alone, which is a WCAG 1.4.1 failure and, in
    practice, leaves anyone who cannot tell the two greens apart with no way to
    know whether the student record on screen is real. The colour is kept as a
    familiar cue; the strip says what it means.

    role="status" rather than role="alert": this is a standing condition, not an
    event. An alert would interrupt whatever the screen reader was saying on
    every single page load.
--}}
@props([
    'label' => null,
    'when' => null,
])

@php
    // `when` lets a caller force the ribbon on or off. Useful in a style guide
    // that has to show it while running in production.
    $wsuShow = $when ?? \WSU\WayneUi\Support\Environment::shouldShowRibbon();
@endphp

@if ($wsuShow)
    <div {{ $attributes->merge(['class' => 'wsu-env-ribbon', 'role' => 'status']) }}>
        <x-wsu::icon name="triangle-alert" />
        {{ $slot->isEmpty() ? ($label ?? \WSU\WayneUi\Support\Environment::label()) : $slot }}
    </div>
@endif
