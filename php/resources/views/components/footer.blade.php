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
])

@php
    $wsuLinks = collect($links ?? config('wayne-ui.footer.links', []))->filter()->values();
    $wsuCopyright = $copyright
        ?? config('wayne-ui.footer.copyright')
        ?? '© '.date('Y').' Wayne State University';
@endphp

<footer {{ $attributes->class('wsu-footer') }}>
    <div class="wsu-footer__inner">
        @if ($mark)
            {{--
                Masked in CSS, so the mark takes the theme color instead of
                being a fixed-color image that goes dark-on-dark. The
                accessible name lives on the element, which is why this is a
                div with role="img" rather than an <img> with an alt, matching
                Footer.vue's default and apps/examples/static-html.
            --}}
            <div class="wsu-footer__mark" role="img" aria-label="Warrior Strong"></div>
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
