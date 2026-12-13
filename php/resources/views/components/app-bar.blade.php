{{--
    The application bar.

    ONE BAR, NOT THREE.

    A public site stacks the university masthead above the site's own navigation
    because the university's identity is the point. An internal tool is not a
    marketing surface: a full masthead, a wayne.edu search box and an application
    bar together spend roughly 140px of vertical space and a good deal of
    attention before the user reaches anything they came for, and a dashboard has
    neither to spare. So on the internal template the two collapse into one bar -
    the shield establishes Wayne State, the application name establishes the
    tool, and the rest belongs to the tool.

    On the public template the official masthead sits above this bar, so the
    shield and divider are dropped (they would be the second and third WSU marks
    on the page) and the application's own search becomes an expanding field
    rather than a second permanent box next to wayne.edu's.

    The current nav item is marked with aria-current, never a `.active` class:
    chrome.css styles the attribute directly, so the visual state and the
    accessible state are one fact and cannot drift apart. Which item is current
    is decided by WSU\WayneUi\Support\Nav. See that class for why 1.x's
    global navActive() helper had to go.
--}}
@props([
    'template' => null,
    'brand' => null,
    'home' => null,
    'nav' => null,
    'search' => null,
    'user' => null,
    'themeToggle' => null,
    'mark' => null,
    'sidebar' => null,
    'searchId' => 'app-search',
])

@php
    $wsuTemplate = $template ?? (string) config('wayne-ui.template', 'internal');
    $wsuPublic = $wsuTemplate === 'public';

    $wsuBrand = $brand ?? app(\WSU\WayneUi\Breadcrumbs::class)->appName();
    $wsuHome = $home ?? (string) config('wayne-ui.home', '/');

    $wsuNav = collect($nav ?? config('wayne-ui.nav', []))->filter()->values();

    $wsuSearch = $search ?? (bool) config('wayne-ui.search.enabled', true);
    $wsuThemeToggle = $themeToggle ?? (bool) config('wayne-ui.theme_toggle', true);

    // The shield only appears where there is no official masthead to carry it.
    $wsuMark = $mark ?? ! $wsuPublic;

    $wsuSidebarId = $sidebar ?? ((bool) config('wayne-ui.sidebar.enabled', true) ? 'app-sidebar' : null);

    $wsuUser = $user;

    if ($wsuUser === null && config('wayne-ui.user.enabled', true) && app()->bound('auth') && auth()->check()) {
        foreach ((array) config('wayne-ui.user.attributes', ['name']) as $wsuAttribute) {
            $wsuCandidate = data_get(auth()->user(), $wsuAttribute);

            if (is_string($wsuCandidate) && $wsuCandidate !== '') {
                $wsuUser = $wsuCandidate;
                break;
            }
        }
    }
@endphp

<header {{ $attributes->class(['wsu-app-bar', 'wsu-app-bar--compact' => ! $wsuPublic]) }}>
    <div class="wsu-app-bar__inner">

        @if ($wsuSidebarId)
            <button class="wsu-btn wsu-btn--icon wsu-app-bar__toggle wsu-app-bar__toggle--nav"
                    type="button" data-wsu-drawer-toggle="{{ $wsuSidebarId }}">
                <span class="wsu-sr-only">Open navigation menu</span>
                <x-wsu::icon name="menu" />
            </button>
        @endif

        @if ($wsuMark)
            {{-- Links to the university, not to the application. The brand next
                 to it is the application's own home. --}}
            <a class="wsu-app-bar__mark" href="{{ config('wayne-ui.university_url', 'https://wayne.edu/') }}">
                <img src="{{ \WSU\WayneUi\Support\Asset::mark('wsu-shield.svg') }}"
                     alt="Wayne State University" width="72" height="65">
            </a>
            <span class="wsu-app-bar__divider" aria-hidden="true"></span>
        @endif

        <a class="wsu-app-bar__brand" href="{{ $wsuHome }}">{{ $wsuBrand }}</a>

        @if ($wsuNav->isNotEmpty())
            <nav class="wsu-app-bar__nav" aria-label="Primary">
                @foreach ($wsuNav as $wsuItem)
                    @php
                        $wsuCurrent = \WSU\WayneUi\Support\Nav::current(
                            $wsuItem['route'] ?? $wsuItem['current'] ?? $wsuItem['url'] ?? null
                        );
                    @endphp
                    <a class="wsu-app-bar__item"
                       href="{{ $wsuItem['url'] ?? '#' }}"
                       @if ($wsuCurrent) aria-current="{{ $wsuCurrent }}" @endif>
                        {{-- wsu-app-bar__item-icon is what sizes the glyph to its
                             label and sets its resting strength. AppBar.vue and
                             wsu_app_bar() add the same class, and
                             scripts/extract-contract.mjs fails if any of them
                             stops doing so. --}}
                        @isset($wsuItem['icon'])
                            <x-wsu::icon :name="$wsuItem['icon']" class="wsu-app-bar__item-icon" />
                        @endisset
                        {{ $wsuItem['label'] ?? '' }}
                    </a>
                @endforeach
            </nav>
        @endif

        {{--
            The trailing controls, grouped rather than left as loose siblings
            of a spacer. A spacer only pushes whatever shares its own line, so
            once the bar wrapped, some of these could land on the spacer's
            line and the rest would wrap away from it with nothing pushing
            them. Grouped, this cluster wraps or does not as one thing, always
            flush with the trailing edge; see the comment on .wsu-app-bar__end
            in chrome.css.
        --}}
        <div class="wsu-app-bar__end">
            @if ($wsuSearch)
                <x-wsu::app-search :variant="$wsuPublic ? 'expandable' : 'inline'" :id="$searchId" />

                @unless ($wsuPublic)
                    {{-- Below the medium breakpoint the field would crowd out the
                         application name, so it collapses to a button revealing the
                         full-width row beneath the bar. --}}
                    <button class="wsu-btn wsu-btn--icon wsu-app-bar__toggle wsu-app-bar__search-toggle"
                            type="button" data-wsu-search-toggle="{{ $searchId }}-row">
                        <span class="wsu-sr-only">{{ config('wayne-ui.search.label', 'Search this application') }}</span>
                        <x-wsu::icon name="search" />
                    </button>
                @endunless
            @endif

            @if ($wsuThemeToggle)
                <button class="wsu-btn wsu-btn--icon wsu-app-bar__toggle" type="button" data-wsu-theme-toggle>
                    <span class="wsu-sr-only">Switch between light and dark theme</span>
                    <x-wsu::icon name="moon" data-wsu-theme-icon="light" />
                    <x-wsu::icon name="sun" data-wsu-theme-icon="dark" hidden />
                </button>
            @endif

            {{ $actions ?? '' }}

            @if (filled($wsuUser))
                <span class="wsu-app-bar__user">
                    <x-wsu::icon name="user" />
                    <span>{{ $wsuUser }}</span>
                </span>
            @endif
        </div>
    </div>

    @if ($wsuSearch && ! $wsuPublic)
        {{-- Revealed by the search toggle below the medium breakpoint. `hidden`
             rather than shifted off-screen, so the input inside is genuinely out
             of the tab order while collapsed (2.4.3). --}}
        <div class="wsu-app-bar__search-row" id="{{ $searchId }}-row" hidden>
            <x-wsu::app-search :id="$searchId.'-narrow'" :hotkey="false" />
        </div>
    @endif
</header>
