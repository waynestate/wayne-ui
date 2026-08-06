{{--
    The university masthead, for publicly reachable applications.

    Two variants, and the default is the right one almost always:

      official  @waynestate/wsuheader itself, read at render time from the build
                output. Its own search field searches the university website. A
                different control with a different job from the application's
                search in the bar below.

      native    A WayneUI rendering of the same idea using the .wsu-masthead
                classes in chrome.css. For applications that want the university
                lockup and a couple of utility links but not the full official
                header. A sign-in page, say.

    WHY the official markup is NOT written out in this file: 1.x pasted a 2017
    snapshot of the header into a Blade template and never updated it. The
    official component has since renamed its wrapper and nobody noticed for nine
    years. The markup is a dependency; see WSU\WayneUi\Support\OfficialChrome.
--}}
@props([
    'variant' => 'official',
    'wordmark' => null,
    'links' => null,
    'search' => null,
])

@if ($variant === 'official')
    {{--
        Not wrapped in a <header>: <x-wsu::app-bar> already is one, and it
        renders directly below this on every public page, so a second one
        here would give the page two banners where a page may only have one.
        The official markup is a dependency and is never edited; on its own
        it is a div with no landmark, so its login and search regions sit
        outside every landmark on the page, same as the official footer's
        links do below. That is the one exclusion the accessibility suite's
        advisory best-practice pass carries by name for this dependency; see
        apps/a11y/tests/axe.spec.mjs. Reaching for a landmark here anyway is
        what gave the page two banners.
    --}}
    {!! \WSU\WayneUi\Support\OfficialChrome::header() !!}
@else
    {{--
        role="region" with a label, not <nav>: a wordmark linking home is not
        itself a navigation menu, and the search field below already carries
        its own search landmark nested inside without conflict. Without a
        landmark here, the wordmark link and utility links sit outside every
        landmark on the page, unreachable by anyone navigating by region. See
        Masthead.vue's own comment, which reasons through the same choice.
    --}}
    <div {{ $attributes->merge(['class' => 'wsu-masthead', 'role' => 'region', 'aria-label' => 'University']) }}>
        <div class="wsu-masthead__inner">
            <a class="wsu-masthead__wordmark" href="{{ config('wayne-ui.university_url', 'https://wayne.edu/') }}">
                <img src="{{ $wordmark ?? \WSU\WayneUi\Support\Asset::mark('wsu-wordmark-reverse.svg') }}"
                     alt="Wayne State University" width="605" height="65">
            </a>

            <div class="wsu-masthead__utility">
                @foreach (($links ?? []) as $wsuLink)
                    <a class="wsu-masthead__link" href="{{ $wsuLink['href'] ?? $wsuLink['url'] ?? '#' }}">
                        @isset($wsuLink['icon'])
                            <x-wsu::icon :name="$wsuLink['icon']" />
                        @endisset
                        {{ $wsuLink['label'] ?? '' }}
                    </a>
                @endforeach

                @if ($search ?? false)
                    {{-- Searches wayne.edu, deliberately not this application. --}}
                    <form class="wsu-masthead__search" role="search" action="https://wayne.edu/search" method="get">
                        <label class="wsu-sr-only" for="wsu-site-search">Search wayne.edu</label>
                        <input class="wsu-masthead__search-field" id="wsu-site-search" name="q" type="search"
                               placeholder="Search wayne.edu">
                        <button class="wsu-btn wsu-btn--ghost" type="submit">
                            <span class="wsu-sr-only">Search wayne.edu</span>
                            <x-wsu::icon name="search" />
                        </button>
                    </form>
                @endif

                {{ $slot }}
            </div>
        </div>
    </div>
@endif
