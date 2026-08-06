{{--
    The compact application footer, used by the internal template.

    Accessibility and privacy are in the default link set because the university
    is obliged to publish them, and an application that quietly drops them is a
    compliance problem rather than a design decision. Override `links` to add to
    them; there is no reason to remove them.
--}}
@props([
    'links' => null,
    'copyright' => null,
    'mark' => true,
    'markAlt' => 'Warrior Strong',
])

@php
    $wsuLinks = collect($links ?? config('wayne-ui.footer.links', []))->filter()->values();
    $wsuCopyright = $copyright
        ?? config('wayne-ui.footer.copyright')
        ?? '© '.date('Y').' Wayne State University';
@endphp

<footer {{ $attributes->class('wsu-footer') }}>
    <div class="wsu-footer__inner">
        {{--
            true (the default): the themed Warrior Strong mark, masked in CSS
            so it takes the theme colour instead of being a fixed-colour image
            that goes dark-on-dark. The accessible name lives on the element,
            which is why this is a div with role="img" rather than an <img>
            with an alt, matching Footer.vue's default and
            apps/examples/static-html.

            false: no mark at all.

            A string: a unit's own lockup. THE DEFECT this closes: this prop
            only ever checked truthiness, so a caller who passed the URL that
            works on Footer.vue got the themed default silently instead, with
            no error and no visual difference from having passed nothing.
            There is no fixed pair of theme-aware files to key a background
            image off for an arbitrary URL, so a real <img> with its own alt
            is what renders instead, and role/aria-label move off the div,
            which is no longer standing in for an image with no alt text of
            its own.
        --}}
        @if ($mark !== false)
            @if (is_string($mark) && $mark !== '')
                <div class="wsu-footer__mark">
                    <img src="{{ $mark }}" alt="{{ $markAlt }}">
                </div>
            @else
                <div class="wsu-footer__mark" role="img" aria-label="{{ $markAlt }}"></div>
            @endif
        @endif

        @if ($wsuLinks->isNotEmpty())
            <ul class="wsu-footer__links">
                @foreach ($wsuLinks as $wsuLink)
                    <li><a href="{{ $wsuLink['href'] ?? $wsuLink['url'] ?? '#' }}">{{ $wsuLink['label'] ?? '' }}</a></li>
                @endforeach
            </ul>
        @endif

        {{ $slot }}

        <p class="wsu-footer__meta">{{ $wsuCopyright }}</p>
    </div>
</footer>
