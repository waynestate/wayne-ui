<?php

declare(strict_types=1);

/**
 * WayneUI configuration.
 *
 * Every key here has a working default, and the service provider merges this
 * file at register time. WHY that matters: WayneUI 1.x had no
 * `mergeConfigFrom`, so `config('wayne-ui.app-title')` returned null until the
 * developer remembered to run `vendor:publish`. The package's own views then
 * read those nulls and rendered blank titles and broken asset paths, and the
 * failure looked like a bug in the application rather than a missing publish
 * step. Publishing this file is now an option for customisation, never a
 * prerequisite for the package working.
 */
return [

    /*
    |--------------------------------------------------------------------------
    | Template
    |--------------------------------------------------------------------------
    |
    | Which application chrome to render.
    |
    |   'internal'  One compact bar: WSU shield, application name, then the
    |               application's own navigation. For tools behind AccessID
    |               where the user already knows they are at Wayne State and
    |               vertical space is better spent on the task.
    |
    |   'public'    The official wayne.edu masthead and university footer above
    |               and below the application's own bar. For anything a
    |               prospective student or member of the public can reach, where
    |               the university's identity is the point.
    |
    | This is the single switch: it selects the chrome, the stylesheet bundle
    | and the favicon together, so the three cannot be set inconsistently.
    |
    */

    'template' => env('WAYNE_UI_TEMPLATE', 'internal'),

    /*
    |--------------------------------------------------------------------------
    | Identity
    |--------------------------------------------------------------------------
    |
    | 'app_name' falls back to config('app.name') when null, which is nearly
    | always what you want. 'title' is the base of the document title and falls
    | back to the application name in turn.
    |
    */

    'app_name' => null,

    'title' => null,

    'title_separator' => ' | ',

    // Where the application's name in the bar links to.
    'home' => '/',

    // Where the WSU shield in the bar links to. The university, not the app.
    'university_url' => 'https://wayne.edu/',

    /*
    |--------------------------------------------------------------------------
    | Page furniture
    |--------------------------------------------------------------------------
    */

    // Render the <h1> block derived from the breadcrumb trail.
    'page_header' => true,

    // Render the breadcrumb trail above the page header.
    'breadcrumbs' => true,

    // WCAG 2.4.1. There is no good reason to turn this off.
    'skip_link' => true,

    // The theme switch in the application bar.
    'theme_toggle' => true,

    /*
    |--------------------------------------------------------------------------
    | Navigation
    |--------------------------------------------------------------------------
    |
    | Both lists are optional. A component may be passed its items directly
    | instead. Items are arrays:
    |
    |   ['label' => 'Catalog', 'url' => '/catalog', 'route' => 'catalog.*',
    |    'icon' => 'book-open']
    |
    | 'route' is what decides the current page. It accepts a route name, a
    | wildcard pattern, or a list of either. Never a hand-maintained 'active'
    | flag. See WSU\WayneUi\Support\Nav.
    |
    | Sidebar items may carry 'items' => [...] for one level of nesting, and the
    | sidebar list itself may be given as groups:
    |
    |   [['heading' => 'Registration', 'items' => [...]], ...]
    |
    */

    'nav' => [],

    'sidebar' => [
        'enabled' => true,
        'label' => 'Sections',
        'items' => [],
    ],

    /*
    |--------------------------------------------------------------------------
    | Application search
    |--------------------------------------------------------------------------
    |
    | Search *within the application*, records, students, courses. This is not
    | the wayne.edu site search in the official masthead; on a public template
    | both exist, which is why the application's own search collapses into a
    | popover there rather than sitting next to a field that looks identical and
    | does something else.
    |
    */

    'search' => [
        'enabled' => true,
        'action' => null,     // null renders no action, i.e. submits to the current URL
        'method' => 'get',
        'name' => 'q',
        'label' => 'Search this application',
        'placeholder' => 'Search',
        'hotkey' => true,     // Command/Control + K
    ],

    /*
    |--------------------------------------------------------------------------
    | Signed-in user
    |--------------------------------------------------------------------------
    |
    | 'attributes' is tried in order; the first one present on the user model is
    | displayed. AccessID is the WSU convention and is preferred over the full
    | name because it is what appears in the systems people cross-reference.
    |
    */

    'user' => [
        'enabled' => true,
        'attributes' => ['accessid', 'access_id', 'username', 'email', 'name'],
    ],

    /*
    |--------------------------------------------------------------------------
    | Environment ribbon
    |--------------------------------------------------------------------------
    */

    'environment' => [
        'ribbon' => true,
        'production' => ['production', 'prod', 'live'],
        'label' => ':environment. Data here is not real',
        'labels' => [
            'local' => 'Local development. Data here is not real',
            'testing' => 'Testing. Data here is not real',
            'staging' => 'Staging. Data here is not real',
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Footer
    |--------------------------------------------------------------------------
    |
    | The compact footer used by the internal template. Accessibility and
    | privacy are included by default because the university is obliged to
    | publish them and an application that quietly drops them is a compliance
    | problem, not a design choice.
    |
    */

    'footer' => [
        'enabled' => true,
        // 'href', not 'url': Footer.vue reads link.href, and this array has no
        // middleware step translating one into the other the way a nav item
        // does. The one key both the Blade partial and the Vue component read
        // is the one that ships here.
        'links' => [
            ['label' => 'wayne.edu', 'href' => 'https://wayne.edu/'],
            ['label' => 'Help Desk', 'href' => 'https://tech.wayne.edu/'],
            ['label' => 'Accessibility', 'href' => 'https://wayne.edu/accessibility/'],
            ['label' => 'Privacy and University Policies', 'href' => 'https://wayne.edu/policies'],
        ],
        // null renders "© {current year} Wayne State University".
        'copyright' => null,
    ],

    /*
    |--------------------------------------------------------------------------
    | University footer
    |--------------------------------------------------------------------------
    |
    | The full footer used by the public template.
    |
    */

    'university_footer' => [
        'address' => [
            'Wayne State University',
            '42 W. Warren Ave.',
            'Detroit, MI 48202',
        ],
        // 'href', not 'url', on every link here and in 'legal' below: see the
        // matching note on 'footer.links' above.
        'columns' => [
            [
                'heading' => 'University',
                'links' => [
                    ['label' => 'About', 'href' => 'https://wayne.edu/about/'],
                    ['label' => 'Academic programs', 'href' => 'https://wayne.edu/programs'],
                    ['label' => 'Admissions', 'href' => 'https://wayne.edu/admissions/'],
                ],
            ],
            [
                'heading' => 'Resources',
                'links' => [
                    ['label' => 'Academica', 'href' => 'https://academica.aws.wayne.edu/'],
                    ['label' => 'Canvas', 'href' => 'https://canvas.wayne.edu/'],
                    ['label' => 'Help Desk', 'href' => 'https://tech.wayne.edu/'],
                ],
            ],
        ],
        // Matches the official footer's own legal row exactly: the university
        // publishes one combined privacy and policies page, not separate
        // privacy and non-discrimination pages.
        'legal' => [
            ['label' => 'Accessibility', 'href' => 'https://wayne.edu/accessibility/'],
            ['label' => 'Privacy and University Policies', 'href' => 'https://wayne.edu/policies'],
        ],
        'copyright' => null,
    ],

    /*
    |--------------------------------------------------------------------------
    | Assets
    |--------------------------------------------------------------------------
    |
    | Defaults match `php artisan vendor:publish --tag=wayne-ui-assets`.
    | Absolute URLs are passed through untouched, so a CDN works without any
    | other change for 'css', 'css_public', 'theme_js', 'marks', 'favicon' and
    | 'favicon_public'; everything else is resolved with asset(), so
    | sub-directory deployments work too. The fonts and the footer's mark are
    | never configured here at all: they are relative url()s inside the
    | stylesheet itself, so they follow 'css' to wherever it moves.
    |
    | 'icons' is the one exception to "a CDN works without any other change".
    | An SVG <use href> that points at another origin renders nothing in any
    | browser, whatever the response headers say, so moving 'icons' to a CDN
    | only works because wayne-ui-theme.js fetches the sprite itself and
    | rewrites matching <use> elements to a same-document reference. That
    | rewrite only fires when 'theme_js' resolves to the same origin as
    | 'icons'; moved on its own, the two disagree about where the sprite is
    | and every icon on the page renders blank.
    |
    */

    'assets' => [
        'css' => '/vendor/wayne-ui/wayne-ui.css',
        'css_public' => '/vendor/wayne-ui/wayne-ui-official.css',
        'theme_js' => '/vendor/wayne-ui/wayne-ui-theme.js',
        'icons' => '/vendor/wayne-ui/icons.svg',
        'marks' => '/vendor/wayne-ui/marks',
        'favicon' => '/vendor/wayne-ui/marks/wsu-wordmark.svg',
        'favicon_public' => '/vendor/wayne-ui/marks/wsu-shield.svg',

        // The official university chrome, as shipped by @waynestate/wsuheader
        // and @waynestate/wsufooter and copied into the CSS build output. These
        // are HTML fragments read from disk at render time. Never copied into a
        // Blade view, because that is precisely how 1.x's masthead drifted nine
        // years out of date without anyone noticing.
        'official_header' => '/vendor/wayne-ui/official-header.html',
        'official_footer' => '/vendor/wayne-ui/official-footer.html',
    ],

    /*
    |--------------------------------------------------------------------------
    | Vite
    |--------------------------------------------------------------------------
    |
    | When enabled the shell emits @vite(...) instead of plain <link> and
    | <script> tags, so the stylesheet is fingerprinted and hot module reload
    | works in development. `wayne-ui:install` turns this on for applications
    | that already have a Vite pipeline.
    |
    | Only app-shell.blade.php (the Blade path) reads this key, and it is
    | app.js below because that is genuinely what `laravel new`'s Blade
    | scaffold ships. The Inertia scaffold ships resources/js/app.ts instead,
    | but that difference never reaches this array: the Inertia path builds
    | its own @vite(...) call directly from its own layout, never from
    | config('wayne-ui.vite.entries'). A stack mismatch here would be a wrong
    | comment, not a wrong build, but it is still fixed so a reader does not
    | go looking for a bug that is not there.
    |
    */

    'vite' => [
        'enabled' => false,
        'entries' => ['resources/css/app.css', 'resources/js/app.js'],
    ],

    /*
    |--------------------------------------------------------------------------
    | Inertia
    |--------------------------------------------------------------------------
    |
    | Which shared props HandleWayneUi contributes. Turn off anything the
    | application shares itself, so a prop is never written from two places.
    |
    */

    'inertia' => [
        'enabled' => true,
        'namespace' => 'wayneUi',
        'share' => [
            'app' => true,
            'user' => true,
            'breadcrumbs' => true,
            'nav' => true,
            'environment' => true,
        ],
    ],

];
