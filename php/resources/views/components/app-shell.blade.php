{{--
    The whole document: <html> to </html>.

    WHY the shell owns the document rather than extending a layout the
    application writes: the <head> is where most of the accessibility and
    performance decisions live. The pre-paint theme script, the viewport meta
    that must not disable zoom, the stylesheet order, the title. Every one of
    those was something a 1.x consumer had to copy into their own layout and
    keep in step with the package, and none of them did. Owning the document
    means an application upgrades the chrome by upgrading the package.

    An application that genuinely needs its own <html> can still compose the
    parts: <x-wsu::app-bar>, <x-wsu::sidebar> and the rest are all usable alone.

    THE TEMPLATE FLIP

      internal (default)  compact bar carrying the shield, then the app's own
                          navigation, then the compact footer. For tools behind
                          AccessID.

      public              the official wayne.edu masthead above the app's bar,
                          and the official university footer below. For anything
                          the public can reach.

    One config key selects the chrome, the stylesheet bundle and the favicon
    together, so those three cannot be set inconsistently.

    THE AUTOMATIC PAGE HEADER

    The shell renders <x-wsu::page-header> for you, and that component renders
    nothing at all unless the breadcrumb service has a heading. So a page that
    pushes crumbs gets its <h1> for free, and a page that does not can write its
    own header in the slot without ending up with two. Pass `:page-header="false"`
    to place your own on a page that does push crumbs.
--}}
@props([
    'title' => null,
    'description' => null,
    'lang' => 'en',
    'template' => null,
    'layout' => null,
    'brand' => null,
    'home' => null,
    'nav' => null,
    'sidebarItems' => null,
    'sidebarLabel' => null,
    'sidebarId' => 'app-sidebar',
    'search' => null,
    'user' => null,
    'themeToggle' => null,
    'breadcrumbs' => null,
    'pageHeader' => null,
    'heading' => null,
    'subheading' => null,
    'main' => 'main',
])

@php
    $wsuBreadcrumbService = app(\WSU\WayneUi\Breadcrumbs::class);

    $wsuTemplate = $template ?? (string) config('wayne-ui.template', 'internal');
    $wsuPublic = $wsuTemplate === 'public';

    if (filled($title)) {
        $wsuBreadcrumbService->setTitle($title);
    }
    if (filled($heading)) {
        $wsuBreadcrumbService->setHeading($heading);
    }
    if (filled($subheading)) {
        $wsuBreadcrumbService->setSubheading($subheading);
    }

    $wsuHasSidebar = isset($sidebar)
        || filled($sidebarItems)
        || ((bool) config('wayne-ui.sidebar.enabled', true) && filled(config('wayne-ui.sidebar.items', [])));

    $wsuLayout = $layout ?? ($wsuHasSidebar ? 'sidebar' : 'plain');
    $wsuShowSidebar = $wsuLayout === 'sidebar' && $wsuHasSidebar;

    $wsuShowBreadcrumbs = $breadcrumbs ?? (bool) config('wayne-ui.breadcrumbs', true);
    $wsuShowPageHeader = $pageHeader ?? (bool) config('wayne-ui.page_header', true);

    $wsuVite = (bool) config('wayne-ui.vite.enabled', false);
@endphp
{{--
    data-wsu-sprite is always emitted, not only when 'wayne-ui.assets.icons' is
    overridden. It comes from the exact same Asset::sprite() call every
    <x-wsu::icon> uses for its <use href>, so the two can never disagree about
    where the sprite is. Leaving it off in the common case would mean
    wayne-ui-theme.js still had to guess (a sibling of its own script URL) and
    that guess happens to match today, which is exactly the kind of agreement
    that only holds by coincidence and stops holding the day someone points
    'icons' at a CDN without knowing this attribute exists.
--}}
<!doctype html>
<html lang="{{ $lang }}" data-wsu-sprite="{{ \WSU\WayneUi\Support\Asset::sprite() }}">
<head>
<meta charset="utf-8">
{{-- No maximum-scale and no user-scalable=no: disabling zoom fails WCAG 1.4.4
     and is the single most common accessibility defect in a mobile layout. --}}
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{{ $wsuBreadcrumbService->getTitle() }}</title>
@if (filled($description))
<meta name="description" content="{{ $description }}">
@endif

<link rel="icon" href="{{ \WSU\WayneUi\Support\Asset::favicon($wsuTemplate) }}">
@if ($wsuVite)
@vite(config('wayne-ui.vite.entries', []))
@else
<link rel="stylesheet" href="{{ \WSU\WayneUi\Support\Asset::stylesheet($wsuTemplate) }}">
@endif

{{--
    Apply the stored theme before first paint.

    Without this the page renders light and then flips, which is an unpleasant
    flash for everyone and a genuine problem for anyone sensitive to sudden
    luminance changes. Inline and synchronous on purpose: an external script,
    even a blocking one, is a round trip during which the wrong theme is
    already on screen.

    Vite::cspNonce() rather than a prop this component asks for on every page:
    Laravel already carries a per-response nonce facility built for this exact
    problem, one value shared through the container for the life of the
    request, so an application calls Vite::useCspNonce() once, typically in
    the same middleware that sets the Content-Security-Policy header, and every
    inline tag on the page, this one included, agrees on the value without
    being told it by hand. It is null until an application calls that method,
    so a page with no policy of its own gets the identical tag emitted before
    this existed, nothing here to escape because nothing is written. See the
    Content-Security-Policy section of the Laravel and Blade guide.
--}}
@php($wsuNonce = \Illuminate\Support\Facades\Vite::cspNonce())
<script{!! $wsuNonce ? ' nonce="'.e($wsuNonce).'"' : '' !!}>
@verbatim
  (function () {
    try {
      var stored = localStorage.getItem('wsu-theme')
      var dark = stored === 'wsu-dark' || (stored !== 'wsu' &&
          matchMedia('(prefers-color-scheme: dark)').matches)
      var root = document.documentElement
      root.setAttribute('data-theme', dark ? 'wsu-dark' : 'wsu')
      root.classList.add(dark ? 'dark' : 'light')
      root.style.colorScheme = dark ? 'dark' : 'light'
    } catch (e) {}
  })()
</script>
@endverbatim

{{--
    Loaded unconditionally, Vite or not. The theme runtime is what makes the
    toggle, the drawer and the error summary's autofocus work, and it is
    published to public/vendor/wayne-ui (or pointed at a CDN via
    'wayne-ui.assets.theme_js') independently of whatever bundles the
    application's own JavaScript, the same way 'css' and 'icons' above already
    resolve independently of the Vite strategy.

    This used to be @unless ($wsuVite), on the assumption that a Vite-enabled
    application would import the runtime itself, the way the Inertia guide's
    Vue plugin does. Nothing did: wayne-ui:install never touches
    resources/js/app.js, and the Blade guide never told a reader to add the
    import by hand. The result was a Blade-plus-Vite application, which is what
    `laravel new` produces by default, silently getting no WayneUI JavaScript
    at all. See qa/claims/install-laravel-blade.md.
--}}
<script type="module" src="{{ \WSU\WayneUi\Support\Asset::url('theme_js') }}"></script>

{{ $head ?? '' }}
</head>

<body>

@if (config('wayne-ui.skip_link', true))
<x-wsu::skip-link :target="$main" />
@endif

<div {{ $attributes->class(['wsu-shell', 'wsu-shell--sidebar' => $wsuShowSidebar, 'wsu-shell--centered' => $wsuLayout === 'centered']) }}>

    {{ $ribbon ?? '' }}
    @unless (isset($ribbon))
        <x-wsu::env-ribbon />
    @endunless

    @if ($wsuPublic)
        <x-wsu::masthead />
    @endif

    @isset($bar)
        {{ $bar }}
    @else
        <x-wsu::app-bar
            :template="$wsuTemplate"
            :brand="$brand"
            :home="$home"
            :nav="$nav"
            :search="$search"
            :user="$user"
            :theme-toggle="$themeToggle"
            :sidebar="$wsuShowSidebar ? $sidebarId : false" />
    @endisset

    <div class="wsu-shell__body">

        @if ($wsuShowSidebar)
            {{--
                :nav is the same list app-bar above just rendered, passed
                through explicitly rather than left to the sidebar's own config
                fallback, so an app that overrides $nav here does not end up
                with app-bar showing one list and the drawer's copy of it
                showing another.
            --}}
            @isset($sidebar)
                <x-wsu::sidebar :id="$sidebarId" :label="$sidebarLabel" :nav="$nav">{{ $sidebar }}</x-wsu::sidebar>
            @else
                <x-wsu::sidebar :id="$sidebarId" :label="$sidebarLabel" :items="$sidebarItems" :nav="$nav" />
            @endisset
        @endif

        {{--
            tabindex="-1" so the skip link can actually move focus here. Without
            it the browser scrolls to <main> and leaves focus on <body>, so the
            next Tab goes back to the top of the page. The skip link appears to
            work for a sighted mouse user and does nothing for a keyboard one.
        --}}
        <main class="wsu-shell__main" id="{{ $main }}" tabindex="-1">

            @if ($wsuShowBreadcrumbs)
                <x-wsu::breadcrumbs />
            @endif

            @if ($wsuShowPageHeader)
                @isset($actions)
                    <x-wsu::page-header>
                        <x-slot:actions>{{ $actions }}</x-slot:actions>
                    </x-wsu::page-header>
                @else
                    <x-wsu::page-header />
                @endisset
            @endif

            {{ $slot }}
        </main>
    </div>

    @isset($footer)
        {{ $footer }}
    @else
        @if ($wsuPublic)
            <x-wsu::university-footer />
        @elseif (config('wayne-ui.footer.enabled', true))
            <x-wsu::footer />
        @endif
    @endisset
</div>

{{ $scripts ?? '' }}
</body>
</html>
