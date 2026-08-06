{{--
    The full university footer, for publicly reachable applications.

    WHY this exists at all: 1.x had a switch to overlay the official wayne.edu
    masthead. The right idea, since a public site should be unmistakably Wayne
    State. But it only ever did the header. Its "footer" was a Warrior Strong
    image and a credit link back to the package. A public site with official
    branding at the top and nothing at the bottom is missing the contact,
    accessibility and non-discrimination information the university is expected
    to publish. So the pairing is explicit:

      internal application  ->  <x-wsu::app-bar>   + <x-wsu::footer>
      publicly reachable    ->  <x-wsu::masthead>  + <x-wsu::university-footer>

    Two variants, matching the masthead:

      official  @waynestate/wsufooter itself, read at render time from the build
                output. Never copied into this file. See OfficialChrome.
      native    the .wsu-university-footer layout in chrome.css, driven by config
--}}
@props([
    'variant' => 'official',
    'address' => null,
    'columns' => null,
    'legal' => null,
    'copyright' => null,
])

@if ($variant === 'official')
    {{--
        The official markup is a dependency and is never edited, but on its own
        it is a div with no landmark. <footer> wraps it without touching a
        single attribute inside it, and gives the page the one contentinfo
        landmark it needs.
    --}}
    <footer>
        {!! \WSU\WayneUi\Support\OfficialChrome::footer() !!}
    </footer>
@else
    @php
        $wsuAddress = collect($address ?? config('wayne-ui.university_footer.address', []))->filter()->values();
        $wsuColumns = collect($columns ?? config('wayne-ui.university_footer.columns', []))->filter()->values();
        $wsuLegal = collect($legal ?? config('wayne-ui.university_footer.legal', []))->filter()->values();
        $wsuCopyright = $copyright
            ?? config('wayne-ui.university_footer.copyright')
            ?? '© '.date('Y').' Wayne State University';
    @endphp

    <footer {{ $attributes->class('wsu-university-footer') }}>
        <div class="wsu-university-footer__inner">
            <div class="wsu-university-footer__top">
                <div>
                    {{-- A real link home, matching UniversityFooter.vue: a wordmark
                         this size reads as the site's own identity, worth the same
                         click home the application bar's mark already gives. --}}
                    <a class="wsu-university-footer__mark" href="{{ config('wayne-ui.university_url', 'https://wayne.edu/') }}">
                        <img src="{{ \WSU\WayneUi\Support\Asset::mark('wsu-wordmark-reverse.svg') }}"
                             alt="Wayne State University" width="605" height="65">
                    </a>

                    @if ($wsuAddress->isNotEmpty())
                        {{-- A real <address>, so assistive technology can find the
                             contact details rather than a stack of divs. --}}
                        <address class="wsu-university-footer__address">
                            @foreach ($wsuAddress as $wsuLine)
                                {{ $wsuLine }}@unless ($loop->last)<br>@endunless
                            @endforeach
                        </address>
                    @endif
                </div>

                @foreach ($wsuColumns as $wsuColumn)
                    @php
                        $wsuColumnId = 'wsu-footer-'.\Illuminate\Support\Str::slug((string) ($wsuColumn['heading'] ?? 'column-'.$loop->index));
                    @endphp
                    <div>
                        <p class="wsu-university-footer__heading" id="{{ $wsuColumnId }}">{{ $wsuColumn['heading'] ?? '' }}</p>
                        <ul class="wsu-university-footer__list" aria-labelledby="{{ $wsuColumnId }}">
                            @foreach (($wsuColumn['links'] ?? []) as $wsuLink)
                                <li><a href="{{ $wsuLink['href'] ?? $wsuLink['url'] ?? '#' }}">{{ $wsuLink['label'] ?? '' }}</a></li>
                            @endforeach
                        </ul>
                    </div>
                @endforeach
            </div>

            <div class="wsu-university-footer__bottom">
                @if ($wsuLegal->isNotEmpty())
                    <ul class="wsu-university-footer__legal">
                        @foreach ($wsuLegal as $wsuLink)
                            <li><a href="{{ $wsuLink['href'] ?? $wsuLink['url'] ?? '#' }}">{{ $wsuLink['label'] ?? '' }}</a></li>
                        @endforeach
                    </ul>
                @endif

                <p class="wsu-university-footer__copyright">{{ $wsuCopyright }}</p>
            </div>

            {{ $slot }}
        </div>
    </footer>
@endif
