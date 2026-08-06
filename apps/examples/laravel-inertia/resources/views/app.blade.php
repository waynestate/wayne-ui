{{--
    The Inertia root view. Rendered once per full page load; every navigation
    after that replaces the page component and leaves this document alone.

    Three things belong here rather than in a Vue component, because all three
    have to be right before any JavaScript runs: the language, the viewport, and
    the theme.
--}}
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
{{-- No maximum-scale and no user-scalable=no: disabling zoom fails WCAG 1.4.4
     and is the most common accessibility defect in a mobile layout. --}}
<meta name="viewport" content="width=device-width, initial-scale=1">

{{-- The controller has already run, so the breadcrumb trail exists and the
     title it implies is available here. app.js keeps it current across
     client-side navigations from the same shared prop. --}}
<title>{{ app(\WSU\WayneUi\Breadcrumbs::class)->getTitle() }}</title>

<link rel="icon" href="{{ asset('vendor/wayne-ui/marks/wsu-wordmark.svg') }}">

{{--
    The published bundle, not a Vite import.

    The *official* one, because /catalog renders the real @waynestate masthead
    and footer and those need their vendored stylesheets. An application with
    only internal pages should link wayne-ui.css instead: the official chrome is
    not free, and an internal tool is not a marketing surface.

    Linked rather than bundled because the stylesheet references the university
    marks and the six Lato files by relative URL, and they sit next to it in
    public/vendor/wayne-ui exactly as the CSS build arranged them.
--}}
<link rel="stylesheet" href="{{ \WSU\WayneUi\Support\Asset::url('css_public') }}">

{{--
    Apply the stored theme before first paint.

    An explicit choice stored under wsu-theme always wins. Otherwise the page
    follows prefers-color-scheme, because someone who has already set their
    machine to dark should not have to say so again in every application, and
    falls back to light only when neither is present. An unrecognised stored
    value is discarded and falls through to the OS preference, not straight
    to light.

    Inline and synchronous on purpose, and here rather than in app.js: a module
    script is deferred, so by the time the bundle runs the page has already
    painted light and anyone who prefers dark watches it flip. That is an
    unpleasant flash for everyone and a real problem for anyone sensitive to
    sudden luminance changes.
--}}
{{--
    The nonce is the same one `@vite()` below uses, read back from
    `Vite::cspNonce()`. It is null until something calls `Vite::useCspNonce()`,
    so the attribute is omitted entirely rather than rendered empty when no
    middleware has minted one: `nonce=""` matches no policy and is worse than
    absent.

    This example carried no nonce at all until 2.0.5, while the guide it exists
    to demonstrate printed exactly this pattern. An example that contradicts its
    own guide teaches the wrong thing twice, once to whoever copies it and once
    to whoever compares the two and believes the example.
--}}
<script{!! ($wsuNonce = \Illuminate\Support\Facades\Vite::cspNonce()) ? ' nonce="'.e($wsuNonce).'"' : '' !!}>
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

@vite('resources/js/app.js')
@inertiaHead
</head>

<body>
@inertia
</body>
</html>
