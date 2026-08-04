{{--
    A bounded region of content.

    The title renders as a real heading rather than a styled <p>, so a card
    contributes to the document outline and a screen reader user can jump
    between cards with heading navigation. `level` exists because a card's
    correct heading level depends on where the page put it, and guessing h2
    every time produces outlines that skip levels.

    WHY THE CARD ITSELF CARRIES NO aria-labelledby: a <div> has no implicit
    role, and ARIA ignores a labelling attribute on an element with a generic
    role, so it would sit in the markup and name nothing.
    apps/examples/static-html/index.html gives the id to the heading and
    points a real landmark inside the card, its <form>, at that id instead.
    Follow the same pattern at the call site: use `title` for the heading and
    its id, then label whatever landmark actually sits inside the card.

    WHY THE ID GOES THROUGH UniqueId: the id is a slug of the title, and two
    cards titled the same thing would otherwise derive the same heading id,
    so a landmark inside the second card that points at it names the first
    card's heading instead. Only reached when the caller has not supplied
    `titleId`. See WSU\WayneUi\Support\UniqueId.
--}}
@props([
    'title' => null,
    'level' => 2,
    'titleId' => null,
])

@php
    $wsuTag = 'h'.max(1, min(6, (int) $level));
    $wsuTitleId = $titleId ?? (filled($title) ? app(\WSU\WayneUi\Support\UniqueId::class)->for('card-'.\Illuminate\Support\Str::slug((string) $title)) : null);
@endphp

<div {{ $attributes->class('wsu-card') }}>
    @if (filled($title))
        <{{ $wsuTag }} class="wsu-card__title" id="{{ $wsuTitleId }}">{{ $title }}</{{ $wsuTag }}>
    @endif

    {{ $slot }}

    @isset($footer)
        <div class="wsu-card__footer">{{ $footer }}</div>
    @endisset
</div>
