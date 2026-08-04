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
            <div class="wsu-footer__mark">
                <img src="{{ \WSU\WayneUi\Support\Asset::mark('warrior-strong.svg') }}"
                     alt="Warrior Strong" width="380" height="30">
            </div>
        @endif

        @if ($wsuLinks->isNotEmpty())
            <ul class="wsu-footer__links">
                @foreach ($wsuLinks as $wsuLink)
                    <li><a href="{{ $wsuLink['url'] ?? '#' }}">{{ $wsuLink['label'] ?? '' }}</a></li>
                @endforeach
            </ul>
        @endif

        {{ $slot }}

        <p class="wsu-footer__meta">{{ $wsuCopyright }}</p>
    </div>
</footer>
