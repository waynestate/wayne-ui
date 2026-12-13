<?php

declare(strict_types=1);

use PHPUnit\Framework\TestCase as PhpUnitTestCase;

/*
|--------------------------------------------------------------------------
| The framework-free path
|--------------------------------------------------------------------------
|
| php/standalone/wayne-ui.php has to work with nothing: no Composer, no
| autoloader, no framework, no container, no config repository. That is the
| audience WayneUI 1.x failed completely. It shipped as a Laravel package and
| nothing else, so every application that was not a modern Laravel application
| was told, in effect, to rewrite itself first, and did not.
|
| So this file deliberately does NOT extend the Testbench TestCase the rest of
| the suite uses. If any assertion below ever needs a booted Laravel application
| to pass, the file it is testing has stopped being framework-free and the
| audience it exists for has quietly lost it again.
|
| The assertions themselves read contract/markup-contract.json, which is
| extracted from apps/examples/static-html/*.html, and check it against the two
| pages in apps/examples/raw-php. A hand-written snapshot would only record what
| the helpers did on the day it was written; it could not notice that a template
| changed, which is the one failure worth catching.
|
| Note the direction of every assertion: the contract must be a SUBSET of what
| the helpers render. A page may contain more than the example does; it may
| never contain less.
|
*/

uses(PhpUnitTestCase::class);

require_once dirname(__DIR__).'/standalone/wayne-ui.php';

/** The repository root, found by walking up from this file. */
function wsuRoot(): string
{
    return dirname(__DIR__, 2);
}

/** @return array<string, mixed> */
function wsuContract(): array
{
    static $contract = null;

    if ($contract === null) {
        $path = wsuRoot().'/contract/markup-contract.json';

        expect(file_exists($path))->toBeTrue(
            'contract/markup-contract.json is missing. Run: node scripts/extract-contract.mjs'
        );

        $contract = json_decode((string) file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);
    }

    return $contract;
}

/**
 * Render one of the raw-PHP example pages.
 *
 * The example app IS the test fixture. A separate fixture page would be a second
 * thing to keep in step, and the first time the two diverged the suite would be
 * proving something about a page nobody ships.
 *
 * wsu_reset() first, because the options are process-wide by design: one page's
 * `env` must not leak into the next page's ribbon. That is the same reset a
 * long-running worker (RoadRunner, FrankenPHP) needs between requests, so
 * exercising it here is not merely test hygiene.
 */
function wsuRenderExample(string $template): string
{
    wsu_reset();

    $page = wsuRoot().'/apps/examples/raw-php/'.($template === 'public' ? 'public.php' : 'index.php');

    ob_start();

    try {
        include $page;
    } finally {
        $html = (string) ob_get_clean();
    }

    return $html;
}

/** @return list<string> every distinct wsu-* class in a blob of HTML */
function wsuClassesIn(string $html): array
{
    preg_match_all('/class="([^"]*)"/', $html, $matches);

    $classes = [];

    foreach ($matches[1] as $attribute) {
        foreach (preg_split('/\s+/', trim($attribute)) ?: [] as $class) {
            if (str_starts_with($class, 'wsu-')) {
                $classes[$class] = true;
            }
        }
    }

    return array_keys($classes);
}

/**
 * Every element carrying a component class, with the tag it used and the
 * accessibility attributes it carried.
 *
 * Mirrors elementsFor() in scripts/extract-contract.mjs, with the same
 * word-boundary matching, so `wsu-app-bar__search` groups the field, the row and
 * the toggle exactly as the extractor does.
 *
 * @return array{tags: list<string>, a11y: list<string>, count: int}
 */
function wsuElementsFor(string $html, string $componentClass): array
{
    $a11yAttributes = [
        'aria-current', 'aria-label', 'aria-labelledby', 'aria-describedby',
        'aria-hidden', 'aria-invalid', 'aria-expanded', 'aria-selected', 'aria-controls', 'aria-live',
        'role', 'scope', 'tabindex', 'hidden', 'autofocus',
    ];

    preg_match_all(
        '/<([a-z0-9]+)([^>]*\bclass="[^"]*\b'.preg_quote($componentClass, '/').'\b[^"]*"[^>]*)>/i',
        $html,
        $matches,
        PREG_SET_ORDER
    );

    $tags = [];
    $a11y = [];

    foreach ($matches as [, $tag, $attributes]) {
        $tags[strtolower($tag)] = true;

        foreach ($a11yAttributes as $attribute) {
            // Anchored on whitespace rather than \b: bare `hidden` shares a word
            // boundary with the tail of `aria-hidden`, both sides of the hyphen,
            // so \bhidden\b matched an aria-hidden element carrying no real
            // `hidden` attribute at all. Also covers the boolean form, since
            // `hidden` on its own has no `=` to anchor on.
            if (preg_match('/(?:^|\s)'.preg_quote($attribute, '/').'(=|\s|$)/', $attributes)) {
                $a11y[$attribute] = true;
            }
        }
    }

    return [
        'tags' => array_keys($tags),
        'a11y' => array_keys($a11y),
        'count' => count($matches),
    ];
}

/* ---------------------------------------------------------------- classes */

it('emits every class the static template does', function (string $template) {
    $contract = wsuContract()['templates'][$template];

    $rendered = wsuClassesIn(wsuRenderExample($template));
    $missing = array_values(array_diff($contract['classes'], $rendered));

    expect($missing)->toBe([], sprintf(
        "The raw-PHP %s page is missing %d class(es) the static template emits:\n  %s\n".
        'Source of truth: %s',
        $template,
        count($missing),
        implode("\n  ", $missing),
        $contract['source'],
    ));
})->with(['internal', 'public']);

/* ------------------------------------------------------- data attributes */

it('emits every data-wsu-* hook theme.js drives', function (string $template) {
    $html = wsuRenderExample($template);

    $missing = array_values(array_filter(
        wsuContract()['templates'][$template]['dataAttributes'],
        fn (string $attribute): bool => ! str_contains($html, $attribute)
    ));

    // These are the behaviour contract, not decoration: theme.js finds the
    // drawer, the search and the theme toggle through them, so markup with the
    // right classes and none of these looks correct and does nothing at all.
    expect($missing)->toBe([], 'Missing behaviour hooks: '.implode(', ', $missing));
})->with(['internal', 'public']);

/* ------------------------------------------------------------- components */

it('uses the same element and the same ARIA for every component', function (string $template) {
    $contract = wsuContract()['templates'][$template];
    $html = wsuRenderExample($template);

    foreach ($contract['components'] as $component => $expected) {
        $actual = wsuElementsFor($html, $component);

        expect($actual['count'])->toBeGreaterThan(
            0,
            "The raw-PHP {$template} page renders no .{$component} at all."
        );

        // The tag is not cosmetic. A <nav> that becomes a <div> loses its
        // landmark, and a <button> that becomes an <a> loses Space, Enter and
        // the difference between navigating and acting.
        expect(array_diff($expected['tags'], $actual['tags']))->toBe(
            [],
            ".{$component} should use <".implode('>, <', $expected['tags']).
            '> but rendered <'.implode('>, <', $actual['tags']).'>'
        );

        // These are the attributes a reimplementation quietly drops: the markup
        // still looks right and the component is broken for anyone not using a
        // mouse.
        expect(array_diff($expected['a11y'], $actual['a11y']))->toBe(
            [],
            ".{$component} is missing ".implode(', ', array_diff($expected['a11y'], $actual['a11y']))
        );
    }
})->with(['internal', 'public']);

/* -------------------------------------------------------------- landmarks */

it('renders a navigable document', function (string $template) {
    $landmarks = wsuContract()['templates'][$template]['landmarks'];
    $html = wsuRenderExample($template);

    if ($landmarks['skipLink']) {
        expect($html)->toMatch('/class="[^"]*wsu-skip-link/');
    }

    if ($landmarks['main']) {
        expect($html)->toMatch('/<main[^>]*id="main"/');
    }

    if ($landmarks['mainFocusable']) {
        // Without tabindex the browser scrolls to <main> and leaves focus on
        // <body>, so the skip link works for a mouse user and does nothing at
        // all for a keyboard one.
        expect($html)->toMatch('/<main[^>]*tabindex="-1"/');
    }

    if ($landmarks['lang']) {
        expect($html)->toMatch('/<html[^>]*\blang="/');
    }

    if ($landmarks['navLabelled']) {
        preg_match_all('/<nav\b([^>]*)>/', $html, $navs);

        expect($navs[1])->not->toBe([]);

        foreach ($navs[1] as $attributes) {
            expect($attributes)->toMatch(
                '/aria-label(ledby)?=/',
                "A <nav> was rendered with no accessible name: <nav{$attributes}>"
            );
        }
    }
})->with(['internal', 'public']);

it('puts the skip link first in the tab order', function () {
    // A skip link that comes after the navigation it exists to skip is
    // decoration (WCAG 2.4.1), and "it is in there somewhere" is not the test.
    $html = wsuRenderExample('internal');

    $skip = strpos($html, 'wsu-skip-link');
    $bar = strpos($html, 'wsu-app-bar');

    expect($skip)->toBeInt()->and($bar)->toBeInt()->and($skip)->toBeLessThan($bar);
});

/* -------------------------------------------------------------- decisions */

it('matches the recorded chrome decision for each template', function () {
    $decisions = wsuContract()['decisions'];

    $internal = wsuRenderExample('internal');
    $public = wsuRenderExample('public');

    // Internal: one compact bar, shield only, and no official masthead.
    expect($decisions['internal']['chrome'])->toBe('wsu-app-bar--compact')
        ->and($internal)->toContain('wsu-app-bar--compact')
        ->and($decisions['internal']['hasOfficialMasthead'])->toBeFalse()
        ->and($internal)->not->toContain('class="wsuheader"')
        ->and($internal)->toContain('wsu-app-bar__mark');

    // Public: the official chrome, the expanding search, and no second shield.
    expect($decisions['public']['hasOfficialMasthead'])->toBeTrue()
        ->and($public)->toContain('class="wsuheader"')
        ->and($public)->toContain('class="wsufooter"')
        ->and($public)->toContain('wsu-app-bar__search--expandable')
        ->and($public)->not->toContain('wsu-app-bar--compact')
        ->and($public)->not->toContain('wsu-app-bar__mark');
});

it('picks the stylesheet and the favicon from the template, never separately', function () {
    // The official masthead's styles ship in their own bundle. An internal app
    // must not pay for them, and a public one that links the wrong bundle gets
    // an unstyled masthead. Both follow from one option and cannot be set
    // inconsistently.
    expect(wsuRenderExample('internal'))
        ->toContain('assets/wayne-ui/wayne-ui.css')
        ->toContain('marks/wsu-wordmark.svg')
        ->not->toContain('wayne-ui-official.css');

    expect(wsuRenderExample('public'))
        ->toContain('assets/wayne-ui/wayne-ui-official.css')
        ->toContain('marks/wsu-shield.svg');
});

/* ---------------------------------------------------------- CDN overrides */

it('resolves icons.svg against the shared base when nothing is overridden', function () {
    wsu_reset();

    expect(wsu_icon('menu'))->toContain('href="assets/wayne-ui/icons.svg#wsu-menu"');
});

it('still moves every asset when only the shared base is set', function () {
    // An existing consumer who only ever set 'assets' must see no change: the
    // per-asset keys are additions, not a replacement for the base.
    wsu_reset();
    wsu_configure(['assets' => 'https://cdn.wayne.edu/wayne-ui']);

    expect(wsu_icon('menu'))->toContain('href="https://cdn.wayne.edu/wayne-ui/icons.svg#wsu-menu"');
    expect(wsu_stylesheet())->toBe('https://cdn.wayne.edu/wayne-ui/wayne-ui.css');
    expect(wsu_mark('wsu-shield.svg'))->toBe('https://cdn.wayne.edu/wayne-ui/marks/wsu-shield.svg');
});

it('points icons at a different origin without moving the css or the marks', function () {
    wsu_reset();
    wsu_configure(['assets_icons' => 'https://cdn.wayne.edu/icons.svg']);

    expect(wsu_icon('menu'))->toContain('href="https://cdn.wayne.edu/icons.svg#wsu-menu"');

    // Setting icons alone must not drag the rest of the asset base with it.
    expect(wsu_stylesheet())->toBe('assets/wayne-ui/wayne-ui.css')
        ->and(wsu_mark('wsu-shield.svg'))->toBe('assets/wayne-ui/marks/wsu-shield.svg');
});

it('honours an icons override in rendered application chrome, not just in the resolver', function () {
    // The defect was that wsu_icon_href() already accepted an override and
    // wsu_icon(), the function every call site in this file actually uses,
    // never passed one through. Rendering the whole shell is what proves the
    // fix reaches every one of those call sites, not only the one under
    // direct test.
    wsu_reset();
    wsu_configure([
        'assets_icons' => 'https://cdn.wayne.edu/icons.svg',
        'app_name' => 'Registration',
        'sidebar' => [['label' => 'My schedule', 'url' => '/schedule']],
    ]);

    $html = wsu_shell_start().wsu_shell_end();

    expect($html)
        ->toContain('href="https://cdn.wayne.edu/icons.svg#wsu-menu"')  // the drawer toggle
        ->toContain('href="https://cdn.wayne.edu/icons.svg#wsu-search"') // the search field
        ->not->toContain('assets/wayne-ui/icons.svg');
});

it('puts data-wsu-sprite on html, matching what every use href resolves to', function () {
    // theme.js reads data-wsu-sprite off <html> to know what to fetch, then
    // rewrites a <use> pointing at that same URL to a bare fragment. Computed
    // two different ways the two can drift, and the failure is every icon on
    // the page rendering blank with nothing in the console to explain why.
    wsu_reset();
    wsu_configure(['sidebar' => [['label' => 'My schedule', 'url' => '/schedule']]]);

    $html = wsu_shell_start().wsu_shell_end();

    preg_match('/<html[^>]*\bdata-wsu-sprite="([^"]+)"/', $html, $sprite);
    preg_match('/href="([^"]+)#wsu-menu"/', $html, $use);

    expect($sprite[1] ?? null)->toBe('assets/wayne-ui/icons.svg')
        ->and($sprite[1] ?? null)->toBe($use[1] ?? null);
});

it('reaches data-wsu-sprite from assets_icons, the standalone override', function () {
    // The same override that moves an icon's href to a CDN must move
    // data-wsu-sprite there too, or theme.js keeps fetching the old origin
    // while the markup points somewhere it never rewrites.
    wsu_reset();
    wsu_configure([
        'assets_icons' => 'https://cdn.wayne.edu/icons.svg',
        'sidebar' => [['label' => 'My schedule', 'url' => '/schedule']],
    ]);

    $html = wsu_shell_start().wsu_shell_end();

    expect($html)
        ->toContain('<html lang="en" data-wsu-sprite="https://cdn.wayne.edu/icons.svg">')
        ->toContain('href="https://cdn.wayne.edu/icons.svg#wsu-menu"');
});

it('passes all four absolute prefixes through untouched, matching Asset::url()', function () {
    // http://, https://, // and data: are the same four prefixes
    // WSU\WayneUi\Support\Asset::url() checks, in the same order, so the two
    // paths cannot drift on what counts as "already a URL".
    foreach ([
        'http://cdn.wayne.edu/icons.svg',
        'https://cdn.wayne.edu/icons.svg',
        '//cdn.wayne.edu/icons.svg',
        'data:image/svg+xml;base64,AAAA',
    ] as $override) {
        wsu_reset();
        wsu_configure(['assets_icons' => $override]);

        expect(wsu_icon('menu'))->toContain('href="'.$override.'#wsu-menu"');
    }
});

/* ----------------------------------------------------------- theme script */

it('emits the pre-paint theme snippet byte for byte from the templates', function () {
    // Not "something equivalent". The snippet is inline and synchronous because
    // an external script, even a blocking one, is a round trip during which the
    // wrong theme is already on screen.
    $template = (string) file_get_contents(
        wsuRoot().'/apps/examples/static-html/index.html'
    );

    preg_match('#<script>\s*\(function \(\).*?</script>#s', $template, $match);

    expect($match)->not->toBeEmpty('The static template no longer contains the theme snippet.')
        ->and(trim(wsu_theme_script()))->toBe(trim($match[0]));
});

it('follows the OS preference and falls back to light', function () {
    $script = wsu_theme_script();

    // Someone who has set their machine to dark should not have to say so
    // again in every application, so the OS preference is consulted whenever
    // there is no stored choice. A corrupted or unrecognised stored value is
    // discarded and falls through to the OS preference, not straight to
    // light: that is what the `stored !== 'wsu'` guard is for.
    expect($script)
        ->toContain('prefers-color-scheme')
        ->toContain('matchMedia')
        ->toContain("stored === 'wsu-dark' || (stored !== 'wsu' &&")
        ->toContain("dark ? 'wsu-dark' : 'wsu'");

    // And it is in the <head>, before the stylesheet can paint the wrong theme.
    $html = wsuRenderExample('internal');

    expect(strpos($html, 'wsu-theme'))->toBeLessThan((int) strpos($html, '<body>'));
});

it('discards an unrecognised stored value instead of trusting it', function () {
    // Neither `wsu` nor `wsu-dark` is treated as no stored choice at all, which
    // means it falls through to the OS preference, not straight to light. A
    // corrupted value cannot strand someone in a theme they did not pick.
    $script = wsu_theme_script();

    expect($script)->toContain("stored !== 'wsu' &&\n          matchMedia('(prefers-color-scheme: dark)').matches)");
});

it('adds no nonce attribute when none is given, matching the static template byte for byte', function () {
    // The byte-for-byte test above already covers the no-argument call. This
    // pins the explicit-null and empty-string cases too, since a raw PHP page
    // with no Content-Security-Policy of its own must see no change at all.
    expect(wsu_theme_script(null))->toStartWith('<script>')
        ->and(wsu_theme_script(''))->toStartWith('<script>');
});

it('carries a given nonce on the script tag, escaped, so a per-request CSP can allow it', function () {
    // Raw PHP has a server, unlike the static HTML path, so a nonce minted
    // fresh per response is the fit here, not a hash of fixed bytes.
    $script = wsu_theme_script('R4nd0m+Value/==');

    expect($script)->toStartWith('<script nonce="R4nd0m+Value/==">')
        ->and(substr_count($script, '<script'))->toBe(1);

    // The value is not trusted blindly: it goes through the same escaping as
    // every other attribute this file writes.
    expect(wsu_theme_script('"><script>alert(1)</script>'))
        ->not->toContain('"><script>alert(1)</script>')
        ->toContain('&quot;&gt;&lt;script&gt;');
});

it('threads csp_nonce from wsu_shell_start() onto the theme script and nowhere else', function () {
    wsu_reset();

    $html = wsu_shell_start(['csp_nonce' => 'abc123']);

    expect($html)->toContain('<script nonce="abc123">')
        // The module script tag loads from an already-allowlisted host, so it
        // does not need the nonce too; adding one there would be pointless
        // busywork repeated on every request for no protection gained.
        ->and($html)->not->toContain('wayne-ui-theme.js" nonce=')
        ->and(substr_count($html, 'nonce="abc123"'))->toBe(1);
});

/* ------------------------------------------------------------- escaping */

it('escapes an application name containing a script tag', function () {
    wsu_reset();

    $html = wsu_shell_start([
        'app_name' => '<script>alert("xss")</script>',
        'breadcrumbs' => [['label' => '<img src=x onerror=alert(1)>']],
        'user' => '"><b>ee6515</b>',
    ]);

    // The payload must appear nowhere as markup: not in the <title>, not in the
    // brand link, not in the <h1> the breadcrumb implies, not in the user chip.
    expect($html)
        ->not->toContain('<script>alert')
        ->not->toContain('<img src=x')
        ->not->toContain('<b>ee6515</b>')
        ->toContain('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;')
        ->toContain('&lt;img src=x onerror=alert(1)&gt;');

    // Only the theme snippet is a real <script> on the page.
    expect(substr_count($html, '<script'))->toBe(2); // the snippet and the module
});

it('renders a shortcut as a real <kbd>, not a styled span', function () {
    expect(wsu_kbd('Esc'))->toBe('<kbd class="wsu-kbd">Esc</kbd>');
});

it('renders link tabs with aria-current rather than a fake tab widget', function () {
    $html = wsu_tabs([
        ['label' => 'Open', 'url' => '/open', 'current' => true],
        ['label' => 'Closed', 'url' => '/closed'],
    ], ['panel_html' => '<p>Panel</p>']);

    expect($html)
        ->toContain('class="wsu-tabs__list" aria-label="Sections"')
        ->toContain('aria-current="page" aria-selected="true"')
        ->toContain('<p>Panel</p>')
        ->not->toContain('role="tab"');
});

it('renders every panel of the scripted tabs, handed to the shared runtime', function () {
    $html = wsu_tabs([
        ['id' => 'schedule', 'label' => 'Schedule', 'content' => '<p>Monday and Wednesday</p>'],
        ['id' => 'prerequisites', 'label' => 'Prerequisites', 'content' => '<p>CSC 1100</p>'],
    ], ['js' => true, 'label' => 'Course details']);

    expect($html)->toContain('class="wsu-tabs" data-wsu-tabs');
    expect($html)
        ->toContain('role="tablist" aria-label="Course details"')
        ->toContain('id="tab-schedule"')
        ->toContain('aria-controls="panel-schedule"')
        ->toContain('aria-selected="true"')
        ->toContain('aria-selected="false"')
        ->toContain('id="panel-schedule"')
        ->toContain('<p>Monday and Wednesday</p>')
        ->toContain('id="panel-prerequisites"')
        ->toContain('<p>CSC 1100</p>');

    expect(preg_match('/id="panel-prerequisites"[^>]*hidden/', $html))->toBe(1);
    expect(preg_match('/id="panel-schedule"[^>]*hidden/', $html))->toBe(0);
});

it('renders a carousel with its dots handed to the shared runtime, and no autoplay', function () {
    $html = wsu_carousel([
        ['id' => 'aid', 'label' => 'Apply for financial aid', 'content' => '<p>The priority deadline for Fall 2027 is March 1.</p>'],
        ['id' => 'advising', 'label' => 'Extended advising hours', 'content' => '<p>Advising is open until 7 PM on Tuesdays this month.</p>'],
    ], 'Campus highlights');

    expect($html)->toContain('class="wsu-carousel" data-wsu-carousel role="region" aria-roledescription="carousel" aria-label="Campus highlights"');
    expect($html)
        ->toContain('role="tablist" aria-label="Slides in Campus highlights"')
        ->toContain('id="carousel-tab-aid"')
        ->toContain('aria-controls="carousel-panel-aid"')
        ->toContain('aria-selected="true"')
        ->toContain('id="carousel-tab-advising"')
        ->toContain('aria-selected="false"')
        ->toContain('aria-label="Previous slide"')
        ->toContain('aria-label="Next slide"')
        ->toContain('id="carousel-panel-aid"')
        ->toContain('<p>The priority deadline for Fall 2027 is March 1.</p>')
        ->toContain('id="carousel-panel-advising"')
        ->toContain('<p>Advising is open until 7 PM on Tuesdays this month.</p>');

    expect(preg_match('/id="carousel-panel-advising"[^>]*hidden/', $html))->toBe(1);
    expect(preg_match('/id="carousel-panel-aid"[^>]*hidden/', $html))->toBe(0);

    // No autoplay, so unlike wsu_countdown() and wsu_text_rotate() there is no
    // aria-pressed pause control to go with an interval this does not have.
    expect($html)->not->toContain('aria-pressed');
});

it('carries a status paragraph for the shared runtime to announce a slide change into, and it starts empty', function () {
    // Previous and Next keep focus on themselves, so nothing else on the
    // page tells a screen reader user the slide changed. Reported externally
    // against the deployed 2.0.7 showcase: pressing either button announces
    // nothing. The paragraph is what packages/css/src/theme.js writes the
    // new slide's name into; it is not the region itself, which would
    // announce on every autoplay tick if this carousel ever grew one.
    $html = wsu_carousel([
        ['id' => 'aid', 'label' => 'Apply for financial aid', 'content' => '<p>The priority deadline for Fall 2027 is March 1.</p>'],
        ['id' => 'advising', 'label' => 'Extended advising hours', 'content' => '<p>Advising is open until 7 PM on Tuesdays this month.</p>'],
    ], 'Campus highlights');

    expect($html)->toContain('<p class="wsu-carousel__status wsu-sr-only" role="status" data-wsu-carousel-status></p>');
});

it('never lets a status dot carry its status by colour alone', function () {
    expect(wsu_status_dot('Registration open', ['variant' => 'success']))->toBe(
        '<span class="wsu-status-dot wsu-status-dot--success">'
        .'<span class="wsu-status-dot__dot" aria-hidden="true"></span>'
        .'Registration open</span>'
    );

    // An unknown variant falls back to neutral rather than emitting an invented class.
    expect(wsu_status_dot('Unknown', ['variant' => 'nope']))->toContain('wsu-status-dot--neutral');
});

it('renders a divider as a labelled separator rather than a bare <hr>', function () {
    expect(wsu_divider('Saved plans'))
        ->toBe('<div class="wsu-divider" role="separator">Saved plans</div>');

    // Unlabelled still carries the role: the rule is a separator either way.
    expect(wsu_divider())->toBe('<div class="wsu-divider" role="separator"></div>');

    expect(wsu_divider('', ['vertical' => true]))->toBe(
        '<div class="wsu-divider wsu-divider--vertical" role="separator" aria-orientation="vertical"></div>'
    );
});

it('names what a progress bar is a percentage of, not only the percentage', function () {
    expect(wsu_progress('Credits enrolled toward the 15 required', 12, ['max' => 15]))->toBe(
        '<progress class="wsu-progress wsu-progress--brand" value="12" max="15" '
        .'aria-label="Credits enrolled toward the 15 required">12%</progress>'
    );

    // No value at all: the browser's native indeterminate state.
    expect(wsu_progress('Loading'))
        ->toBe('<progress class="wsu-progress wsu-progress--brand" max="100" aria-label="Loading"></progress>');
});

it('refuses to render a progress bar with no accessible name', function () {
    wsu_progress('');
})->throws(InvalidArgumentException::class, 'must be given a $label');

it('never lets a loading state carry its meaning by motion alone', function () {
    expect(wsu_loading('Saving changes…'))->toBe(
        '<span class="wsu-loading wsu-loading--brand" role="status">'
        .'<span class="wsu-loading__spinner" aria-hidden="true"></span>'
        .'Saving changes…</span>'
    );
});

it('refuses to render a loading state with no accessible name', function () {
    wsu_loading('');
})->throws(InvalidArgumentException::class, 'must be given a $label');

it('gives every toast variant an icon, a word and a real dismiss button', function (
    string $variant,
    string $icon,
    string $role,
    string $word
) {
    $html = wsu_toast(['variant' => $variant, 'title' => 'Course added', 'message' => 'CSC 2110 is on your schedule.']);

    expect($html)
        ->toContain("wsu-toast wsu-alert--{$variant}")
        ->toContain("role=\"{$role}\"")
        ->toContain("#wsu-{$icon}")
        ->toContain("<span class=\"wsu-sr-only\">{$word}:</span>")
        ->toContain('class="wsu-alert__title">Course added</p>')
        ->toContain('CSC 2110 is on your schedule.')
        ->toContain('<span class="wsu-sr-only">Dismiss notification</span>')
        ->toContain('#wsu-x');
})->with([
    ['info', 'info', 'status', 'Information'],
    ['success', 'circle-check', 'status', 'Success'],
    ['warning', 'triangle-alert', 'status', 'Warning'],
    ['danger', 'circle-alert', 'alert', 'Error'],
]);

it('wraps toasts in a named, single region', function () {
    $html = wsu_toasts_start()
        .wsu_toast(['variant' => 'success', 'title' => 'Course added', 'message' => 'CSC 2110 is on your schedule.'])
        .wsu_toasts_end();

    expect($html)
        ->toContain('class="wsu-toasts"')
        ->toContain('role="region"')
        ->toContain('aria-label="Notifications"')
        ->toContain('wsu-toast wsu-alert--success');
});

it('escapes toast message and title like every other component', function () {
    $html = wsu_toast(['title' => '<b>Hi</b>', 'message' => '<script>alert(1)</script>']);

    expect($html)
        ->not->toContain('<script>alert(1)</script>')
        ->toContain('&lt;script&gt;')
        ->not->toContain('<b>Hi</b>')
        ->toContain('&lt;b&gt;Hi&lt;/b&gt;');
});

it('draws a skeleton as decoration and announces it once', function () {
    expect(wsu_skeleton(['width' => '60%', 'height' => '1.5rem']))->toBe(
        '<span class="wsu-skeleton" aria-hidden="true" style="display:block;inline-size:60%;block-size:1.5rem"></span>'
        .'<span class="wsu-sr-only" role="status">Loading</span>'
    );
});

it('stays silent on every skeleton after the first in a group', function () {
    expect(wsu_skeleton(['label' => '']))->toBe(
        '<span class="wsu-skeleton" aria-hidden="true" style="display:block;inline-size:100%;block-size:1rem"></span>'
    );
});

it('names the person in aria-label when an avatar has only initials to show', function () {
    expect(wsu_avatar('Jane Rivera', ['size' => 'sm']))->toBe(
        '<span class="wsu-avatar wsu-avatar--sm" role="img" aria-label="Jane Rivera">JR</span>'
    );
});

it('names the person in alt, and carries no redundant role, when an avatar has a photo', function () {
    expect(wsu_avatar('Jane Rivera', ['src' => '/jane.jpg']))->toBe(
        '<span class="wsu-avatar"><img class="wsu-avatar__image" src="/jane.jpg" alt="Jane Rivera"></span>'
    );
});

it('refuses to render an avatar that identifies nobody', function () {
    wsu_avatar('');
})->throws(InvalidArgumentException::class, 'must be given a $name');

it('renders a timeline as an ordered list with a decorative marker per entry', function () {
    expect(wsu_timeline([
        ['time' => 'Jan 11', 'datetime' => '2027-01-11', 'title' => 'First day of class'],
        ['time' => 'Apr 26', 'datetime' => '2027-04-26', 'title' => 'Final exam'],
    ]))->toBe(
        '<ol class="wsu-timeline">'
        .'<li class="wsu-timeline__item"><span class="wsu-timeline__marker" aria-hidden="true"></span>'
        .'<time class="wsu-timeline__time" datetime="2027-01-11">Jan 11</time>'
        .'<p class="wsu-timeline__title">First day of class</p></li>'
        .'<li class="wsu-timeline__item"><span class="wsu-timeline__marker" aria-hidden="true"></span>'
        .'<time class="wsu-timeline__time" datetime="2027-04-26">Apr 26</time>'
        .'<p class="wsu-timeline__title">Final exam</p></li>'
        .'</ol>'
    );
});

it('renders an empty timeline as an empty list rather than an error', function () {
    expect(wsu_timeline([]))->toBe('<ol class="wsu-timeline"></ol>');
});

it('renders an accordion as native details and summary, open only where asked', function () {
    $html = wsu_accordion([
        ['summary' => 'Why do I have an advising hold?', 'content' => 'First answer.', 'open' => true],
        ['summary' => 'Can I register for a closed section?', 'content' => 'Second answer.'],
    ]);

    expect($html)
        ->toStartWith('<div class="wsu-accordion">')
        ->toContain('<details class="wsu-accordion__item" open><summary class="wsu-accordion__summary">Why do I have an advising hold?')
        ->toContain('<div class="wsu-accordion__panel">First answer.</div>')
        ->toContain('<details class="wsu-accordion__item"><summary class="wsu-accordion__summary">Can I register for a closed section?')
        ->toContain('<div class="wsu-accordion__panel">Second answer.</div>')
        ->toEndWith('</div>');
});

it('renders a chat as an ordered list, the sender always named in real text', function () {
    $html = wsu_chat([
        ['from' => 'received', 'name' => 'Pat Nguyen', 'time' => '9:14 AM', 'datetime' => '2026-11-02T09:14', 'message' => 'Which did you want to do?'],
        ['from' => 'sent', 'name' => 'You', 'time' => '9:20 AM', 'datetime' => '2026-11-02T09:20', 'message' => 'Approve the overload, please.', 'status' => 'Delivered'],
    ], 'Conversation with your advisor');

    expect($html)
        ->toStartWith('<ol class="wsu-chat" aria-live="polite" aria-label="Conversation with your advisor">')
        ->toContain('<li class="wsu-chat__message">')
        ->toContain('<li class="wsu-chat__message wsu-chat__message--sent">')
        ->toContain('<span class="wsu-chat__name">Pat Nguyen</span>')
        ->toContain('<time class="wsu-chat__time" datetime="2026-11-02T09:14">9:14 AM</time>')
        ->toContain('<span class="wsu-chat__status">Delivered</span>')
        ->toEndWith('</ol>');

    // The received message carries no status footer, since none was given.
    expect(substr_count($html, 'wsu-chat__status'))->toBe(1);
});

it('renders an empty chat as an empty list rather than an error', function () {
    expect(wsu_chat([]))->toBe('<ol class="wsu-chat" aria-live="polite" aria-label="Conversation"></ol>');
});

it('renders a code block with a copy button and no script of its own', function () {
    $html = wsu_code_block('webcal://calendar.wayne.edu/registration/ee6515.ics', [
        'lang' => 'webcal',
        'label' => 'calendar subscription link',
    ]);

    expect($html)
        ->toStartWith('<div class="wsu-codeblock" data-wsu-codeblock data-wsu-codeblock-label="calendar subscription link">')
        ->toContain('<span class="wsu-codeblock__lang">webcal</span>')
        ->toContain('<button class="wsu-btn wsu-btn--outline wsu-btn--sm wsu-codeblock__copy" type="button" data-wsu-codeblock-copy>')
        ->toContain('<span class="wsu-codeblock__copy-state" data-wsu-codeblock-state="idle">')
        ->toContain('<span class="wsu-codeblock__copy-state" data-wsu-codeblock-state="copied" hidden>')
        ->toContain('<span class="wsu-codeblock__copy-state" data-wsu-codeblock-state="failed" hidden>')
        ->toContain('<p class="wsu-codeblock__status wsu-sr-only" role="status" data-wsu-codeblock-status></p>')
        ->toContain('<pre class="wsu-codeblock__pre" tabindex="0" role="region" aria-label="calendar subscription link">')
        ->toContain('<code class="wsu-codeblock__code">webcal://calendar.wayne.edu/registration/ee6515.ics</code>')
        ->not->toContain('<script');
});

it('renders a code block with no language label when none is given', function () {
    expect(wsu_code_block('echo hi'))->not->toContain('wsu-codeblock__lang');
});

it('opens a browser frame with an aria-hidden toolbar and a decorative address bar', function () {
    expect(wsu_browser_start(['url' => 'reg.wayne.edu/schedule']))->toBe(
        '<div class="wsu-browser">'
        .'<div class="wsu-browser__bar" aria-hidden="true"><span class="wsu-browser__dots"></span>'
        .'<span class="wsu-browser__url">reg.wayne.edu/schedule</span></div>'
        .'<div class="wsu-browser__content">'
    );

    expect(wsu_browser_end())->toBe('</div></div>');

    // No address given: a bare bar, not an empty pill.
    expect(wsu_browser_start())->not->toContain('wsu-browser__url');
});

it('opens a window frame whose title is real text rather than hidden with its dots', function () {
    $html = wsu_window_start(['title' => 'ee6515.ics']);

    expect($html)
        ->toStartWith('<div class="wsu-window"><div class="wsu-window__bar">')
        ->toContain('<span class="wsu-window__dots" aria-hidden="true"></span>')
        ->toContain('<span class="wsu-window__title">ee6515.ics</span>')
        ->not->toContain('wsu-window__title" aria-hidden');

    expect(wsu_window_end())->toBe('</div></div>');

    expect(wsu_window_start())->not->toContain('wsu-window__title');
});

it('opens a phone frame labelled as a group rather than hidden, since its shape is the information', function () {
    expect(wsu_phone_start())->toBe(
        '<div class="wsu-phone" role="group" aria-label="Phone preview">'
        .'<span class="wsu-phone__notch" aria-hidden="true"></span>'
        .'<div class="wsu-phone__screen">'
    );

    expect(wsu_phone_start(['label' => 'Course schedule, on a phone']))
        ->toContain('aria-label="Course schedule, on a phone"');

    expect(wsu_phone_end())->toBe('</div></div>');
});

it('renders a terminal transcript with an aria-hidden, unselectable prompt and no copy button', function () {
    $html = wsu_terminal([
        ['prompt' => '$', 'text' => 'curl -O webcal://calendar.wayne.edu/registration/ee6515.ics'],
        ['prompt' => '>', 'text' => 'Done.'],
    ], ['label' => 'Subscribing to the calendar feed']);

    expect($html)
        ->toBe(
            '<pre class="wsu-terminal" tabindex="0" role="region" aria-label="Subscribing to the calendar feed">'
            .'<code class="wsu-terminal__line"><span class="wsu-terminal__prompt" aria-hidden="true">$</span>'
            .'curl -O webcal://calendar.wayne.edu/registration/ee6515.ics</code>'
            .'<code class="wsu-terminal__line"><span class="wsu-terminal__prompt" aria-hidden="true">&gt;</span>Done.</code>'
            .'</pre>'
        )
        ->not->toContain('<button')
        ->not->toContain('wsu-codeblock');
});

it('renders a terminal continuation line with no prompt at all', function () {
    expect(wsu_terminal([['text' => 'still running']]))
        ->toBe('<pre class="wsu-terminal" tabindex="0" role="region" aria-label="terminal output"><code class="wsu-terminal__line">still running</code></pre>');
});

it('renders a terminal line with a highlight modifier for the line an example is about', function () {
    $html = wsu_terminal([
        ['prompt' => '$', 'text' => 'npm run build'],
        ['prompt' => '>', 'text' => 'Error!', 'highlight' => true],
    ]);

    expect($html)
        ->toContain('<code class="wsu-terminal__line"><span')
        ->toContain('<code class="wsu-terminal__line wsu-terminal__line--highlight"><span')
        ->toContain('Error!');
});

it('renders a terminal with the nowrap modifier so a long line scrolls instead of wrapping', function () {
    $html = wsu_terminal([['prompt' => '~', 'text' => 'a very long line']], ['nowrap' => true]);

    expect($html)->toBe(
        '<pre class="wsu-terminal wsu-terminal--nowrap" tabindex="0" role="region" aria-label="terminal output">'
        .'<code class="wsu-terminal__line"><span class="wsu-terminal__prompt" aria-hidden="true">~</span>a very long line</code>'
        .'</pre>'
    );
});

it('renders a countdown labelled by its own sentence, with a pause control and no script of its own', function () {
    $html = wsu_countdown('2027-11-08T23:59:00-05:00', 'Registration closes in', ['subject' => 'Registration']);

    expect($html)
        ->toContain('data-wsu-countdown data-wsu-countdown-target="2027-11-08T23:59:00-05:00" data-wsu-countdown-label="Registration"')
        ->toContain('role="timer"')
        ->toContain('aria-live="off"')
        ->toContain('data-wsu-countdown-days')
        ->toContain('data-wsu-countdown-pause')
        ->toContain('aria-pressed="false"')
        ->toContain('data-wsu-countdown-pause-state="paused" hidden')
        ->toContain('role="status" data-wsu-countdown-status')
        ->not->toContain('<script');

    preg_match('/id="([^"]+)"/', $html, $id);
    expect($html)->toContain('aria-labelledby="'.$id[1].'"');
});

it('gives two countdowns labelled the same thing different ids so aria-labelledby cannot collide', function () {
    wsu_reset();

    $html = wsu_countdown('2027-11-08T23:59:00-05:00', 'Closes in')
        .wsu_countdown('2027-01-18T23:59:00-05:00', 'Closes in');

    preg_match_all('/id="([^"]+)"/', $html, $ids);

    expect($ids[1])->toHaveCount(2)->and($ids[1][0])->not->toBe($ids[1][1]);
});

it('rotates a list of facts, every one present, only the first marked active, with a pause control', function () {
    $html = wsu_text_rotate([
        '2 seats just opened in CSC 2110.',
        'Advising hours are extended through Friday.',
    ], 'Announcements');

    expect($html)
        ->toContain('data-wsu-rotate data-wsu-rotate-interval="5000"')
        ->toContain('<li class="wsu-rotator__item" data-wsu-rotate-active>2 seats just opened in CSC 2110.</li>')
        ->toContain('<li class="wsu-rotator__item">Advising hours are extended through Friday.</li>')
        ->toContain('data-wsu-rotate-pause')
        ->toContain('aria-pressed="false"')
        ->not->toContain('<script');
});

it('renders an empty rotator rather than an error when given no items', function () {
    expect(wsu_text_rotate([], 'Announcements'))->toContain('<ul class="wsu-rotator__list"');
});

it('escapes every component that takes a value', function () {
    wsu_reset();

    $payload = '"><script>alert(1)</script>';

    $rendered = implode("\n", [
        wsu_alert(['variant' => 'warning', 'title' => $payload, 'body' => $payload]),
        wsu_badge($payload, ['variant' => 'success']),
        wsu_kbd($payload),
        wsu_status_dot($payload, ['variant' => 'success']),
        wsu_divider($payload),
        wsu_progress($payload, 1),
        wsu_loading($payload),
        wsu_avatar($payload),
        wsu_timeline([['time' => $payload, 'datetime' => '2027-01-01', 'title' => $payload]]),
        wsu_accordion([['summary' => $payload, 'content' => wsu_e($payload)]]),
        wsu_chat([['name' => $payload, 'time' => $payload, 'datetime' => '2027-01-01', 'message' => $payload, 'status' => $payload]], $payload),
        wsu_code_block($payload, ['lang' => $payload, 'label' => $payload]),
        wsu_browser_start(['url' => $payload]).wsu_browser_end(),
        wsu_window_start(['title' => $payload]).wsu_window_end(),
        wsu_phone_start(['label' => $payload]).wsu_phone_end(),
        wsu_terminal([['prompt' => $payload, 'text' => $payload]]),
        wsu_countdown('2027-01-01T00:00:00-05:00', $payload, ['subject' => $payload]),
        wsu_text_rotate([$payload, 'Second item'], $payload),
        wsu_stat($payload, $payload),
        wsu_button(['label' => $payload, 'sr_label' => $payload]),
        wsu_breadcrumbs([['label' => $payload, 'url' => '/a'], ['label' => $payload]]),
        wsu_field(['name' => 'x', 'label' => $payload, 'value' => $payload, 'error' => $payload]),
        wsu_field(['name' => 'y', 'type' => 'textarea', 'label' => $payload, 'value' => $payload]),
        wsu_field(['name' => 'z', 'type' => 'select', 'label' => $payload, 'options' => [$payload]]),
        wsu_field(['name' => 'c', 'type' => 'checkbox', 'label' => $payload]),
        wsu_table_start($payload),
        wsu_pagination([['label' => $payload, 'url' => '/1', 'current' => true]]),
        wsu_empty(['message' => $payload, 'icon' => 'book-open']),
        wsu_env_ribbon(['env' => 'staging', 'env_label' => $payload]),
        wsu_footer(['footer_links' => [['label' => $payload, 'url' => '/x']], 'copyright' => $payload]),
    ]);

    expect($rendered)
        ->not->toContain('<script>alert(1)</script>')
        ->toContain('&quot;&gt;&lt;script&gt;');

    // The quote matters as much as the angle bracket: a value that is safe
    // between tags and unsafe inside an attribute is the classic way an
    // "escaped" template still gets you. Nothing may have broken out of a
    // quoted attribute, which would show up as a stray `">` before a letter.
    expect(preg_match('/(id|class|value|aria-label)="[^"]*"[^>\s]/', $rendered))->toBe(0);
});

it('refuses a javascript: URL rather than escaping it and shipping it', function () {
    // htmlspecialchars() does nothing about this: the string contains no
    // characters it encodes, so it survives escaping intact and runs on click.
    wsu_reset();

    $html = wsu_shell_start([
        'app_name' => 'Registration',
        'home' => 'javascript:alert(1)',
        'nav' => [['label' => 'Evil', 'url' => 'JaVaScRiPt:alert(1)']],
        'breadcrumbs' => [['label' => 'A', 'url' => 'data:text/html,<script>alert(1)</script>'], ['label' => 'B']],
    ]);

    expect($html)
        ->not->toContain('javascript:')
        ->not->toContain('JaVaScRiPt:')
        ->not->toContain('data:text/html');

    // Ordinary URLs are untouched. The guard must not be so blunt that it breaks
    // relative links, fragments, query strings or mailto:.
    expect(wsu_url('/courses?term=w27#top'))->toBe('/courses?term=w27#top')
        ->and(wsu_url('https://wayne.edu/'))->toBe('https://wayne.edu/')
        ->and(wsu_url('mailto:help@wayne.edu'))->toBe('mailto:help@wayne.edu')
        ->and(wsu_url('//static.wayne.edu/a.css'))->toBe('//static.wayne.edu/a.css')
        // A colon that is not a scheme (a path segment) must not be mistaken
        // for one, or every deep link with a time in it breaks.
        ->and(wsu_url('/reports/2027-01-01T09:00'))->toBe('/reports/2027-01-01T09:00');
});

it('neutralises a javascript: scheme a browser would reassemble from a tab, a newline or a carriage return', function () {
    // A browser drops every tab, newline and carriage return in a URL before
    // it looks at the scheme, so "java" + tab + "script:alert(1)" reaches the
    // browser as "javascript:alert(1)" while matching no scheme pattern a
    // guard reading the raw string would recognise. Checking the raw string
    // is the whole defect: it reads "no scheme" and waves the payload through.
    expect(wsu_url("java\tscript:alert(1)"))->toBe('#')
        ->and(wsu_url("java\nscript:alert(1)"))->toBe('#')
        ->and(wsu_url("java\rscript:alert(1)"))->toBe('#')
        ->and(wsu_url("java\r\nscript:alert(1)"))->toBe('#')
        // Splitting characters before the scheme too, not only inside it.
        ->and(wsu_url("\tjavascript:alert(1)"))->toBe('#')
        // A plain, unsplit javascript: URL, mixed case, and one preceded by
        // ordinary leading whitespace all still have to be refused: the fix
        // for the split case must not loosen any of these.
        ->and(wsu_url('javascript:alert(1)'))->toBe('#')
        ->and(wsu_url('JaVaScRiPt:alert(1)'))->toBe('#')
        ->and(wsu_url('   javascript:alert(1)'))->toBe('#')
        ->and(wsu_url('data:text/html,<script>alert(1)</script>'))->toBe('#');

    // And every ordinary shape still passes through, tab-and-newline
    // stripping included: nothing here carries a scheme, so there is nothing
    // for the guard to strip or to refuse.
    expect(wsu_url('/courses'))->toBe('/courses')
        ->and(wsu_url('#top'))->toBe('#top')
        ->and(wsu_url('/courses?term=w27&year=2027'))->toBe('/courses?term=w27&amp;year=2027')
        ->and(wsu_url('//static.wayne.edu/a.css'))->toBe('//static.wayne.edu/a.css')
        ->and(wsu_url('mailto:help@wayne.edu'))->toBe('mailto:help@wayne.edu')
        ->and(wsu_url('tel:+13135551234'))->toBe('tel:+13135551234');
});

it('never returns an empty string for invalid UTF-8', function () {
    // htmlspecialchars() without ENT_SUBSTITUTE returns "" on malformed input,
    // which turns an encoding bug into a blank page, and blank output is the one
    // failure nobody notices in review.
    expect(wsu_e("Jos\xE9"))->not->toBe('')
        ->and(wsu_e(null))->toBe('')
        ->and(wsu_e(0))->toBe('0');
});

it('drops an attribute rather than emitting a false one', function () {
    // aria-current="false" is not the same as no aria-current, and some
    // assistive technology announces it.
    expect(wsu_attrs(['aria-current' => null, 'hidden' => false, 'tabindex' => '-1']))
        ->toBe(' tabindex="-1"')
        ->and(wsu_attrs(['hidden' => true]))->toBe(' hidden')
        // An attribute NAME cannot be made safe by escaping, so a hostile one is
        // dropped entirely rather than emitted in some encoded form.
        ->and(wsu_attrs(['foo" onclick="evil()' => 'x']))->toBe('');
});

/* --------------------------------------------------------- current page */

it('marks the current item with aria-current and never with a class', function () {
    $html = wsuRenderExample('internal');

    expect($html)->toContain('class="wsu-app-bar__item" href="/register" aria-current="page"')
        // 1.x emitted class="active", which says nothing to a screen reader: the
        // current page was conveyed by colour alone. chrome.css styles the
        // attribute, so the visual and accessible states are one fact.
        ->not->toContain('class="active"');

    // An exact match by default. 1.x used a prefix test, which lit up two items
    // at once because `courses` also matched `coursesAdmin`.
    expect(wsu_is_current(['url' => '/courses'], '/coursesAdmin'))->toBeFalse()
        ->and(wsu_is_current(['url' => '/courses'], '/courses/'))->toBeTrue()
        ->and(wsu_is_current(['match' => '/courses/*'], '/courses/2110'))->toBeTrue()
        ->and(wsu_is_current(['current' => true], null))->toBeTrue()
        ->and(wsu_is_current(['url' => '/courses'], null))->toBeFalse();
});

/* ------------------------------------------------------ the environment */

it('says which environment it is in words, not in colour', function () {
    // 1.x turned the whole navigation bar maroon. That is information by colour
    // alone (WCAG 1.4.1), and it leaves anyone who cannot tell the two greens
    // apart with no way to know whether the record on screen is real.
    expect(wsu_env_ribbon(['env' => 'staging']))
        ->toContain('Staging. Data here is not real')
        ->toContain('role="status"')      // a standing condition, not an event
        ->toContain('#wsu-triangle-alert');

    // Fails closed. No environment information means no ribbon: one that shows
    // up in production is one everyone learns to ignore.
    expect(wsu_env_ribbon(['env' => null]))->toBe('')
        ->and(wsu_env_ribbon(['env' => 'production']))->toBe('')
        ->and(wsu_env_ribbon(['env' => 'live']))->toBe('')
        ->and(wsu_env_ribbon(['env' => 'production', 'env_ribbon' => true]))->not->toBe('');
});

/* ------------------------------------------------- the official chrome */

it('reads the official chrome from the build output rather than a copy', function () {
    // 1.x pasted a 2017 snapshot of the masthead into a Blade file and it
    // drifted for nine years. Nothing in php/standalone may contain that markup.
    $files = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator(dirname(__DIR__).'/standalone')
    );

    foreach ($files as $file) {
        if (! $file->isFile()) {
            continue;
        }

        expect((string) file_get_contents($file->getPathname()))
            ->not->toContain('class="wsuheader"', "{$file->getFilename()} contains a copy of the official masthead.")
            ->not->toContain('class="wsufooter"', "{$file->getFilename()} contains a copy of the official footer.");
    }

    wsu_reset();
    wsu_configure(['dist_path' => wsuRoot().'/packages/css/dist']);

    $dist = wsuRoot().'/packages/css/dist';

    // wsu_masthead() serves the fragment byte for byte, untouched: no wrapper,
    // because wsu_app_bar() is already the page's <header>. wsu_university_footer()
    // does wrap its fragment, because the public template has no other <footer>
    // to be the page's one contentinfo landmark.
    expect(wsu_masthead())->toBe(
        trim((string) file_get_contents($dist.'/official-header.html'))
    )
        ->and(wsu_university_footer())->toBe(
            '<footer>'.trim((string) file_get_contents($dist.'/official-footer.html')).'</footer>'
        );
});

it('fails loudly rather than silently dropping the university identity', function () {
    wsu_reset();

    // Rendering nothing would ship a public application with no university
    // identity at all, which is the one thing the public template exists to
    // guarantee. The message has to say how to fix it, because the person
    // hitting it is deploying, not reading source.
    expect(fn () => wsu_official_fragment('official-header-not-published.html'))
        ->toThrow(RuntimeException::class, 'packages/css/dist');
});

it('fails on a missing wayne-ui-official.css the same way it fails on a missing header or footer', function () {
    // wayne-ui-official.css is never read server-side: wsu_stylesheet() only
    // ever writes a <link href> and lets the browser fetch it. Left
    // unchecked, a missing copy rendered HTTP 200 with an unstyled,
    // identity-free public page instead of failing the way the two HTML
    // fragments already do. wsu_require_official_css() closes that gap by
    // checking the same candidate paths wsu_masthead() and
    // wsu_university_footer() do, before the <link> is ever written.
    //
    // wsu_official_asset_candidates() always falls back to this repository's
    // own packages/css/dist, which really does carry wayne-ui-official.css,
    // so provoking the miss from inside this repository means running the
    // check from a copy of wayne-ui.php that has no such sibling to fall
    // back to, the same reason the "no framework at all" test below runs a
    // child process instead of asserting in-process.
    $dir = sys_get_temp_dir().'/wsu-official-css-'.getmypid();
    @mkdir($dir, 0777, true);
    copy(dirname(__DIR__).'/standalone/wayne-ui.php', $dir.'/wayne-ui.php');

    // A directory that exists but does not carry wayne-ui-official.css, so
    // every candidate wsu_official_asset_candidates() checks misses, the
    // same shape of failure the header and footer test above uses.
    $emptyDist = wsuRoot().'/apps/examples/raw-php/assets/wayne-ui/marks';

    $script = $dir.'/render.php';
    file_put_contents($script, implode("\n", [
        '<?php',
        'require_once '.var_export($dir.'/wayne-ui.php', true).';',
        'wsu_configure(["template" => "public", "dist_path" => '.var_export($emptyDist, true).']);',
        'echo wsu_stylesheet();',
    ]));

    try {
        $command = escapeshellarg(PHP_BINARY)
            .' -d auto_prepend_file= -d auto_append_file= '
            .escapeshellarg($script).' 2>&1';

        $output = (string) shell_exec($command);
    } finally {
        @unlink($script);
        @unlink($dir.'/wayne-ui.php');
        @rmdir($dir);
    }

    expect($output)
        ->toContain('Uncaught RuntimeException')
        ->toContain('wayne-ui-official.css');

    // An internal template never reads the official chrome at all, so the
    // same missing directory must not raise anything there.
    wsu_reset();
    wsu_configure(['dist_path' => $emptyDist]);

    expect(wsu_stylesheet())->toBe('assets/wayne-ui/wayne-ui.css');
});

it('lets an absolute assets_css_public override skip the disk check', function () {
    // The two HTML fragments have no CDN option; the stylesheet already
    // does, the same way every other asset does. wsu_require_official_css()
    // has to recognise that or a legitimate CDN deployment of the public
    // template would fail on a server that never had the file to begin with.
    wsu_reset();
    wsu_configure([
        'template' => 'public',
        'assets_css_public' => 'https://cdn.wayne.edu/wayne-ui/wayne-ui-official.css',
        'dist_path' => wsuRoot().'/apps/examples/raw-php/assets/wayne-ui/marks',
    ]);

    expect(wsu_stylesheet())->toBe('https://cdn.wayne.edu/wayne-ui/wayne-ui-official.css');
});

/* ----------------------------------------------------- no framework at all */

it('runs with no autoloader, no Composer and no framework', function () {
    // The whole point of this file. A child process with nothing prepended,
    // requiring one file, is the installation instruction taken literally, and
    // it is what proves the claim in the README is still true.
    $script = sys_get_temp_dir().'/wsu-standalone-'.getmypid().'.php';

    file_put_contents($script, implode("\n", [
        '<?php',
        'require_once '.var_export(dirname(__DIR__).'/standalone/wayne-ui.php', true).';',
        'echo class_exists("Composer\\\\Autoload\\\\ClassLoader", false) ? "AUTOLOADER" : "NONE";',
        'echo wsu_alert(["variant" => "warning", "title" => "Advising hold"]);',
        'echo wsu_theme_script();',
    ]));

    try {
        $command = escapeshellarg(PHP_BINARY)
            .' -d auto_prepend_file= -d auto_append_file= '
            .escapeshellarg($script).' 2>&1';

        $output = (string) shell_exec($command);
    } finally {
        @unlink($script);
    }

    expect($output)
        ->toContain('NONE')
        ->toContain('class="wsu-alert wsu-alert--warning"')
        ->toContain('wsu-alert__title')
        ->toContain("localStorage.getItem('wsu-theme')")
        // A notice, a warning or a deprecation would all land in the captured
        // output, and any of them is a defect in a file meant to be dropped into
        // applications whose error reporting we do not control.
        ->not->toContain('Warning')
        ->not->toContain('Notice')
        ->not->toContain('Deprecated')
        ->not->toContain('Fatal');
});

it('survives being loaded twice with plain require, not just require_once', function () {
    // The interesting case is `require`, because `require_once` cannot fail.
    // Applications with home-grown loaders say `require`, and a second binding
    // of these functions is a fatal error that takes the whole page with it.
    //
    // A `defined()` guard at the top of the file does not prevent that: PHP
    // binds unconditionally declared top-level functions when it COMPILES an
    // included file, so the second require fatals before the guard executes.
    // Wrapping the declarations in `if (! function_exists('wsu_e'))` is what
    // makes them bind at runtime, and therefore what makes this pass.
    $before = wsu_theme_script();

    require dirname(__DIR__).'/standalone/wayne-ui.php';
    require dirname(__DIR__).'/standalone/wayne-ui.php';

    expect(wsu_theme_script())->toBe($before)
        ->and(defined('WSU_WAYNE_UI'))->toBeTrue()
        ->and(WSU_WAYNE_UI)->toMatch('/^\d+\.\d+/');
});

it('keeps the guard honest by checking a child process, not just this one', function () {
    // In this process the file is already loaded, so a `require` that did fatal
    // would take the test runner down rather than fail a test. A child process
    // that loads it twice from cold is the assertion that actually reports.
    $script = sys_get_temp_dir().'/wsu-double-require-'.getmypid().'.php';

    file_put_contents($script, implode("\n", [
        '<?php',
        '$lib = '.var_export(dirname(__DIR__).'/standalone/wayne-ui.php', true).';',
        'require $lib;',
        'require $lib;',
        'echo "loaded twice: ", wsu_badge("Open", ["variant" => "success"]);',
    ]));

    try {
        $output = (string) shell_exec(escapeshellarg(PHP_BINARY).' -d auto_prepend_file= '.escapeshellarg($script).' 2>&1');
    } finally {
        @unlink($script);
    }

    expect($output)
        ->toContain('loaded twice: <span class="wsu-badge wsu-badge--success">Open</span>')
        ->not->toContain('Cannot redeclare');
});

/* -------------------------------------------------- the includable partials */

it('renders the same markup through the partials as through the functions', function () {
    // The partials exist for codebases built out of include rather than function
    // calls. They contain no markup of their own, and this is what keeps that
    // true: the day one of them grows a copy of a component is the day the two
    // calling styles start emitting different HTML.
    wsu_reset();

    $options = ['app_name' => 'Course Registration', 'nav' => [['label' => 'Term', 'url' => '/']]];

    $direct = wsu_app_bar($options);

    $wsu = $options;
    ob_start();

    try {
        include dirname(__DIR__).'/standalone/templates/app-bar.php';
    } finally {
        $included = (string) ob_get_clean();
    }

    expect($included)->toBe($direct);
});

/* ------------------------------------------------------------- wsu_field() */

it('wires a required checkbox to its hint, its error and aria-invalid, not just a bare input', function () {
    // Before the fix this branch returned before any of that wiring ran: a
    // checkbox got a label and an input and nothing else. Someone who fails
    // to tick a required box was told nothing about it, sighted or not.
    $html = wsu_field([
        'name' => 'advisor',
        'type' => 'checkbox',
        'label' => 'I have spoken with my advisor',
        'required' => true,
        'hint' => 'Check with your advisor before requesting an override.',
        'error' => 'You must confirm this before continuing.',
    ]);

    expect($html)
        ->toContain('(required)')
        ->toContain('wsu-field__hint')
        ->toContain('wsu-field__error')
        ->toContain('aria-invalid="true"')
        ->toContain('id="advisor-hint"')
        ->toContain('id="advisor-error"');

    preg_match('/<input[^>]*\baria-describedby="([^"]+)"/', $html, $describedBy);

    // Both the hint and the error, in the order they read on screen, and
    // both ids resolve to something that actually exists in the markup above.
    expect($describedBy[1] ?? null)->toBe('advisor-hint advisor-error');
});

it('leaves an optional checkbox with no error alone', function () {
    // The wiring above must not invent an error, a hint or aria-invalid where
    // none was asked for.
    $html = wsu_field([
        'name' => 'newsletter',
        'type' => 'checkbox',
        'label' => 'Send me updates',
    ]);

    expect($html)
        ->not->toContain('(required)')
        ->not->toContain('wsu-field__hint')
        ->not->toContain('wsu-field__error')
        ->not->toContain('aria-invalid')
        ->not->toContain('aria-describedby');
});

it('puts the hint before the control and the error after it, matching Vue exactly', function () {
    // THE DEFECT: this block used to render the control, then the hint, then
    // the error, all after it. packages/vue/src/components/Input.vue puts
    // the hint above the control, "read before the user starts typing rather
    // than discovered afterwards", and the error below it. wsu_field() and
    // the Blade x-wsu::form.input component are supposed to be the same
    // markup through two different calling conventions, and this is the
    // difference that made them not be.
    $html = wsu_field([
        'name' => 'course',
        'label' => 'Course',
        'hint' => 'For example, CSC 2110',
        'error' => 'That course does not exist.',
    ]);

    $hintPosition = strpos($html, 'wsu-field__hint');
    $controlPosition = strpos($html, '<input');
    $errorPosition = strpos($html, 'wsu-field__error');

    expect($hintPosition)->not->toBeFalse()
        ->and($controlPosition)->not->toBeFalse()
        ->and($errorPosition)->not->toBeFalse()
        ->and($hintPosition)->toBeLessThan($controlPosition)
        ->and($controlPosition)->toBeLessThan($errorPosition);
});

it('renders a radio group as a fieldset with one input per option, not a single stray radio', function () {
    // Before the fix `options` was ignored entirely: three options produced
    // one radio input labelled with the group's own label, no fieldset, no
    // legend and no error. A radio group was simply not expressible.
    $html = wsu_field([
        'name' => 'term',
        'type' => 'radio',
        'label' => 'Term',
        'required' => true,
        'hint' => 'Pick the term you are registering for.',
        'error' => 'Choose a term.',
        'value' => 'fall-2027',
        'options' => [
            'winter-2027' => 'Winter 2027',
            'spring-2027' => 'Spring/Summer 2027',
            'fall-2027' => 'Fall 2027',
        ],
    ]);

    expect(substr_count($html, '<fieldset'))->toBe(1)
        ->and(substr_count($html, '<legend'))->toBe(1)
        ->and(substr_count($html, '<input type="radio"'))->toBe(3);

    expect($html)
        ->toContain('<fieldset class="wsu-field" id="term" tabindex="-1"')
        ->toContain('(required)')
        ->toContain('wsu-field__hint')
        ->toContain('wsu-field__error')
        ->toContain('aria-invalid="true"');

    // The error summary landing place: the fieldset itself, not the first
    // option, because the failure being reported is "you did not answer".
    preg_match('/<fieldset[^>]*\baria-describedby="([^"]+)"/', $html, $describedBy);
    expect($describedBy[1] ?? null)->toBe('term-hint term-error');

    // Exactly the selected option is checked, and only it.
    preg_match_all('/<input type="radio"[^>]*>/', $html, $inputs);
    $checked = array_values(array_filter($inputs[0], fn ($input) => str_contains($input, 'checked')));

    expect($checked)->toHaveCount(1)
        ->and($checked[0])->toContain('value="fall-2027"');
});

it('gives each radio option its own id even when two values slug the same', function () {
    // Neither example app renders a radio group, so nothing exercised this
    // markup. Before the fix, "Yes!" and "Yes?" both slugged to "yes" and
    // both options derived the id "topic-yes": both labels pointed at
    // whichever input rendered first, and the second had no accessible name
    // at all. Arrow keys still worked, so the keyboard and the pointer
    // disagreed about what was selected.
    wsu_reset();

    $html = wsu_field([
        'name' => 'topic',
        'type' => 'radio',
        'label' => 'Topic',
        'options' => ['Yes!' => 'Yes!', 'Yes?' => 'Yes?'],
    ]);

    preg_match_all('/<input type="radio"[^>]*\bid="([^"]+)"/', $html, $inputIds);
    preg_match_all('/<label class="wsu-radio" for="([^"]+)"/', $html, $labelFors);

    expect($inputIds[1])->toHaveCount(2)
        ->and($inputIds[1][0])->not->toBe($inputIds[1][1])
        // Every label's `for` names the input right beside it, not both
        // naming the first.
        ->and($labelFors[1])->toBe($inputIds[1]);

    wsu_reset();
});

it('reads a numeric option key as the identifier the server expects, not the label', function () {
    // PHP coerces `1 => 'Freshman'` to an integer key, and every call site
    // that read an int key as "this is a plain list" submitted the label
    // where the server expected the identifier: `num_select=Sophomore`
    // where `2` was expected.
    $radio = wsu_field([
        'name' => 'level',
        'type' => 'radio',
        'options' => [1 => 'Freshman', 2 => 'Sophomore'],
        'value' => '2',
    ]);

    expect($radio)
        ->toContain('value="1"')
        ->toContain('value="2"')
        ->not->toContain('value="Freshman"')
        ->not->toContain('value="Sophomore"');

    preg_match_all('/<input type="radio"[^>]*>/', $radio, $inputs);
    $checked = array_values(array_filter($inputs[0], fn ($input) => str_contains($input, 'checked')));

    expect($checked)->toHaveCount(1)
        ->and($checked[0])->toContain('value="2"');

    $select = wsu_field([
        'name' => 'num_select',
        'type' => 'select',
        'options' => [1 => 'Freshman', 2 => 'Sophomore'],
        'value' => '2',
    ]);

    expect($select)
        ->toContain('<option value="1">Freshman</option>')
        ->toContain('<option value="2" selected>Sophomore</option>');
});

it('selects a list-shaped option by the value it actually submits, not by its array index', function () {
    // Given ['Fall', 'Winter', 'Spring'] and value 'Winter', nothing used to
    // be selected: the comparison ran against the array key (1) rather than
    // the label the option submits. The radio branch got this right; the
    // select branch was the odd one out.
    $html = wsu_field([
        'name' => 'term',
        'type' => 'select',
        'options' => ['Fall', 'Winter', 'Spring'],
        'value' => 'Winter',
    ]);

    expect($html)
        ->toContain('<option value="Fall">Fall</option>')
        ->toContain('<option value="Winter" selected>Winter</option>')
        ->toContain('<option value="Spring">Spring</option>');
});

it('separates the required marker from the label with a space, for a checkbox and a radio group', function () {
    // Before the fix the accessibility tree read
    // "I have spoken with my advisor(required)" and "Delivery(required)":
    // the marker ran straight into the word before it. The input, textarea
    // and select branch of the same function already had the whitespace;
    // these two did not.
    $checkbox = wsu_field([
        'name' => 'advisor',
        'type' => 'checkbox',
        'label' => 'I have spoken with my advisor',
        'required' => true,
    ]);

    expect($checkbox)
        ->toContain('I have spoken with my advisor <span class="wsu-field__required">')
        ->not->toContain('advisor<span');

    $radio = wsu_field([
        'name' => 'delivery',
        'type' => 'radio',
        'label' => 'Delivery',
        'required' => true,
        'options' => ['in-person' => 'In person'],
    ]);

    expect($radio)
        ->toContain('Delivery <span class="wsu-field__required">')
        ->not->toContain('Delivery<span');
});

it('summarises errors as links to the fields that failed', function () {
    $html = wsu_error_summary([
        'course' => 'That course does not exist.',
        'reason' => 'Tell us why you need this override.',
    ]);

    expect($html)
        ->toContain('class="wsu-error-summary" id="error-summary" tabindex="-1"')
        ->toContain('There are problems with 2 answers.')
        ->toContain('<li><a href="#course">That course does not exist.</a></li>')
        ->toContain('<li><a href="#reason">Tell us why you need this override.</a></li>');
});

it('does not combine role="alert" with the focus initErrorSummary() gives it', function () {
    // Both together announce the summary twice, once as a live region and
    // once as the newly focused element; see wsu_error_summary()'s own doc
    // comment and ErrorSummary.vue's, which reasons through the identical
    // trade-off. Autofocus is the default, so role is left off here and the
    // runtime's own focus call is what reaches the screen reader instead.
    $html = wsu_error_summary(['delivery' => 'Choose how you want to attend.']);

    expect($html)->not->toContain('role="alert"')
        ->and($html)->not->toContain('data-wsu-error-summary');
});

it('adds role="alert" and opts out of the runtime focus when autofocus is off', function () {
    // The one case that still needs the live region: nothing is going to move
    // focus there, so role="alert" is what makes the summary announced at
    // all. Left to the runtime, initErrorSummary() would still try to focus
    // an element carrying role="alert", which is the exact double
    // announcement this option exists to avoid, so the opt-out attribute is
    // applied automatically rather than left for the caller to add by hand.
    $html = wsu_error_summary(
        ['delivery' => 'Choose how you want to attend.'],
        ['autofocus' => false]
    );

    expect($html)
        ->toContain('class="wsu-error-summary" id="error-summary" role="alert" tabindex="-1" data-wsu-error-summary="component"');
});

it('names a single error in the singular, matching the Blade error summary', function () {
    expect(wsu_error_summary(['delivery' => 'Choose how you want to attend.']))
        ->toContain('There is a problem with one answer.');
});

it('lands the error summary link on the radio group it names', function () {
    // The two halves of this were tested separately for the Blade component
    // and both passed while the link went nowhere: the summary emitted
    // #delivery and no element in the document had that id, so following it
    // moved the scroll position and left focus on <body>. Assert them
    // against each other here too.
    $summary = wsu_error_summary(['delivery' => 'Choose how you want to attend.']);
    $field = wsu_field([
        'name' => 'delivery',
        'type' => 'radio',
        'label' => 'Delivery',
        'options' => ['in-person' => 'In person', 'online' => 'Online'],
    ]);

    preg_match('/<a href="#([^"]+)">Choose how you want to attend\.<\/a>/', $summary, $link);
    $target = $link[1] ?? null;

    expect($target)->not->toBeNull()
        ->and($field)->toMatch('/<fieldset[^>]*\sid="'.preg_quote($target, '/').'"[^>]*\stabindex="-1"/');
});

it('renders no error summary when nothing failed', function () {
    expect(wsu_error_summary([]))->toBe('');
});

it('uses a native dialog so focus trapping and Escape come from the browser', function () {
    $html = wsu_dialog_start(['id' => 'confirm', 'title' => 'Drop this course?'])
        .'Body'
        .wsu_dialog_end();

    expect($html)
        ->toContain('<dialog class="wsu-dialog" id="confirm" aria-labelledby="confirm-title">')
        ->toContain('<form method="dialog">')
        ->toContain('id="confirm-title">Drop this course?</h2>')
        ->toContain('Body')
        ->toEndWith("</dialog>\n");
});

it('renders a dialog footer only when one is given, matching wsu_card_end', function () {
    $withFooter = wsu_dialog_start(['id' => 'drop'])
        .wsu_dialog_end(['footer_html' => wsu_button(['variant' => 'danger', 'label' => 'Drop course'])]);

    expect($withFooter)->toContain('<div class="wsu-dialog__footer">')
        ->toContain('Drop course');

    $withoutFooter = wsu_dialog_start(['id' => 'drop'])
        .wsu_dialog_end();

    expect($withoutFooter)->not->toContain('wsu-dialog__footer');
});

it('omits the close button when dismissible is false and aria-labelledby when there is no title', function () {
    $html = wsu_dialog_start(['id' => 'wait', 'dismissible' => false]).wsu_dialog_end();

    expect($html)
        ->toContain('<dialog class="wsu-dialog" id="wait">')
        ->not->toContain('aria-labelledby')
        ->not->toContain('Close dialog');
});

it('does not put aria-labelledby on the card div, where ARIA would ignore it', function () {
    // apps/examples/static-html/index.html records a card with no
    // accessibility attributes at all: the id lives on the heading, and any
    // aria-labelledby naming it belongs on a real landmark inside the card,
    // never on a bare, generic-role <div>.
    $html = wsu_card_start(['title' => 'Request an override']);

    expect($html)
        ->toStartWith('<div class="wsu-card">')
        ->not->toContain('aria-labelledby')
        ->toContain('id="card-request-an-override"');
});

it('gives two cards with the same title different heading ids', function () {
    // The id is a slug of the title, so two cards titled "Details" derived
    // the same id, and a landmark inside the second card that pointed at it
    // named the first card's heading instead. wsu_table_start() already had
    // this fix through wsu_unique_id(); wsu_card_start() did not.
    wsu_reset();

    $first = wsu_card_start(['title' => 'Details']);
    $second = wsu_card_start(['title' => 'Details']);

    preg_match('/id="([^"]+)"/', $first, $firstId);
    preg_match('/id="([^"]+)"/', $second, $secondId);

    expect($firstId[1] ?? null)->toBe('card-details')
        ->and($secondId[1] ?? null)->not->toBeNull()
        ->and($secondId[1])->not->toBe($firstId[1]);

    wsu_reset();
});

/* ------------------------------------------------------------ wsu_button() */

it('keeps a two-parameter query string intact through wsu_button, not doubly encoded', function () {
    // wsu_url() already escapes its return value. Handing that to
    // wsu_attrs(), which escapes everything it is given, escaped the "&" a
    // second time: "&amp;amp;", and a browser reading the query string back
    // out of the link never sees the second parameter.
    $html = wsu_button(['label' => 'Filter', 'href' => '/reports?year=2027&term=fall']);

    preg_match('/href="([^"]+)"/', $html, $href);

    expect($href[1] ?? null)->toBe('/reports?year=2027&amp;term=fall')
        ->and($html)->not->toContain('&amp;amp;');

    $query = [];
    parse_str((string) parse_url(html_entity_decode($href[1] ?? ''), PHP_URL_QUERY), $query);

    expect($query)->toBe(['year' => '2027', 'term' => 'fall']);
});

it('keeps a query string intact in the app search action too', function () {
    // The lower-impact twin of the same defect: a GET form replaces its own
    // query string on submit, but the attribute is still wrong until then.
    wsu_reset();

    $html = wsu_app_search(['search_action' => '/search?scope=courses&year=2027']);

    expect($html)
        ->toContain('action="/search?scope=courses&amp;year=2027"')
        ->not->toContain('&amp;amp;');
});

it('renders a disabled link as an inert control rather than one that still navigates', function () {
    // Before the fix, `disabled` was emitted on the <a>, where it means
    // nothing at all: the element stayed tabbable, clickable, and it still
    // navigated on click. `disabled` only ever means something on a real
    // <button>, so a disabled link drops the href instead and says
    // aria-disabled, the same decision
    // php/resources/views/components/button.blade.php already made.
    $html = wsu_button(['label' => 'Delete', 'href' => '/records/9/delete', 'disabled' => true]);

    expect($html)->toStartWith('<a ')
        ->not->toContain('href=')
        ->toContain('aria-disabled="true"')
        ->not->toContain(' disabled');

    // The href survives when the button is not disabled.
    $active = wsu_button(['label' => 'Delete', 'href' => '/records/9/delete']);

    expect($active)->toContain('href="/records/9/delete"')
        ->not->toContain('aria-disabled');

    // The equivalent case with no href gets a real, browser-enforced disabled
    // control instead, which is the one HTML actually understands.
    $button = wsu_button(['label' => 'Delete', 'disabled' => true]);

    expect($button)->toStartWith('<button')
        ->toContain(' disabled')
        ->not->toContain('aria-disabled');
});

/* ------------------------------------------------------ wsu_table_start() */

it('gives two tables with the same caption different ids so aria-labelledby cannot collide', function () {
    // The id is a slug of the caption, so two tables captioned the same way
    // derived the same id, and both regions' aria-labelledby resolved to
    // whichever caption came first in the DOM.
    wsu_reset();

    $first = wsu_table_start('Open sections');
    $second = wsu_table_start('Open sections');

    preg_match('/<table[^>]*\bid="([^"]+)"/', $first, $firstId);
    preg_match('/<table[^>]*\bid="([^"]+)"/', $second, $secondId);

    expect($firstId[1] ?? null)->not->toBeNull()
        ->and($secondId[1] ?? null)->not->toBeNull()
        ->and($firstId[1])->not->toBe($secondId[1]);

    // Each region's aria-labelledby still resolves to its own caption.
    preg_match('/aria-labelledby="([^"]+)"/', $first, $firstLabelledBy);
    preg_match('/aria-labelledby="([^"]+)"/', $second, $secondLabelledBy);

    expect($firstLabelledBy[1] ?? null)->toBe($firstId[1].'-caption')
        ->and($secondLabelledBy[1] ?? null)->toBe($secondId[1].'-caption');

    // An explicit id is never renamed out from under the caller.
    wsu_reset();
    expect(wsu_table_start('Open sections', ['id' => 'sections']))
        ->toContain('id="sections"')
        ->and(wsu_table_start('Open sections', ['id' => 'sections']))
        ->toContain('id="sections"');

    // wsu_reset() clears the registry along with everything else, so a fresh
    // page does not inherit a suffix from the previous one.
    wsu_reset();
    expect(wsu_table_start('Open sections'))->toContain('id="table-open-sections"');
});

/* --------------------------------------------------- wsu_page_header() */

it('renders no heading at all for actions with no title, rather than an empty one', function () {
    // The early return required both the title and the actions to be empty,
    // so actions with no heading fell through it and rendered an empty <h1>.
    // axe reported it at every viewport in both themes.
    wsu_reset();

    $html = wsu_page_header(['actions_html' => '<a href="/courses/new">Add course</a>']);

    expect($html)
        ->not->toContain('<h1')
        ->toContain('wsu-page-header__actions')
        ->toContain('Add course');

    wsu_reset();
});

/* -------------------------------------------------------- wsu_sidebar() */

it('renders no drawer toggle for a sidebar that does not exist', function () {
    // wsu_app_bar() tested `=== []` strictly, while wsu_sidebar() casts to an
    // array first. `'sidebar' => null`, which a call site writes as
    // `$sidebar ?? null`, took the two functions down different branches: a
    // visible, 36 by 36 "Open navigation menu" button that opened a drawer
    // wsu_sidebar() never drew.
    wsu_reset();

    $bar = wsu_app_bar(['sidebar' => null]);
    $sidebar = wsu_sidebar(['sidebar' => null]);

    expect($sidebar)->toBe('')
        ->and($bar)
        ->not->toContain('data-wsu-drawer-toggle')
        ->not->toContain('Open navigation menu');

    wsu_reset();
});

/* -------------------------------------------------------- wsu_app_bar() */

it('gives a nav item icon the class the contract records, as Vue and Blade do', function () {
    // The same value AppBar.vue's and <x-wsu::app-bar>'s tests assert. Through
    // 2.0.8 this path drew a bare wsu-icon: 1.25em at full strength, where the
    // other two drew 1.15em at 0.85.
    wsu_reset();

    $class = wsuContract()['decisions']['appBarItemIcon']['class'];

    $bar = wsu_app_bar(['nav' => [
        ['label' => 'Select courses', 'url' => '/courses', 'icon' => 'clipboard-list'],
        ['label' => 'Catalog', 'url' => '/catalog'],
    ]]);

    preg_match_all('/<a class="wsu-app-bar__item"[^>]*>(.*?)<\/a>/s', $bar, $items);

    expect($items[1])->toHaveCount(2)
        ->and($items[1][0])->toContain('<svg class="wsu-icon '.$class.'" aria-hidden="true">')
        ->and($items[1][0])->toContain('#wsu-clipboard-list"')
        ->and($items[1][0])->toEndWith('Select courses')
        // An item without an icon gets no glyph and no empty placeholder.
        ->and($items[1][1])->toBe('Catalog');

    // The sidebar's icons are sized by their own rule and take no item class.
    $sidebar = wsu_sidebar(['sidebar' => [
        ['label' => 'Select courses', 'url' => '/courses', 'icon' => 'clipboard-list'],
    ]]);

    expect($sidebar)->toContain('#wsu-clipboard-list"')
        ->not->toContain($class);

    wsu_reset();
});

/* -------------------------------------------------------- wsu_masthead() */

it('does not wrap the official masthead in its own header landmark', function () {
    // wsu_app_bar() is already a <header>, and it renders directly below
    // this on the public template. Wrapping the masthead in a second one
    // gives the page two banners where a page may only have one, which is
    // exactly the shape a browser-level landmark count once caught here.
    wsu_reset();
    wsu_configure(['dist_path' => wsuRoot().'/packages/css/dist']);

    $html = wsu_masthead();

    expect($html)
        ->toStartWith('<div class="wsuheader">')
        ->not->toContain('<header');

    wsu_reset();
});

it('renders exactly one header on a public page, not one for the masthead and one for the bar', function () {
    // wsu_masthead() and wsu_app_bar() each rendering their own markup
    // correctly does not guarantee the page they end up on together makes
    // sense: this is the assertion that would have caught two banners
    // without needing a browser, which is what the accessibility suite's
    // landmark count is for and what this suite cannot otherwise see.
    $html = wsuRenderExample('public');

    expect(substr_count($html, '<header'))->toBe(1);
});

it('defaults wsu_masthead() and wsu_university_footer() to the official variant', function () {
    // Raw PHP had no native variant at all before this, so the only way to
    // preserve every existing caller was to make the new option additive:
    // an application that never mentions 'variant' must render exactly what
    // it always has.
    wsu_reset();
    wsu_configure(['dist_path' => wsuRoot().'/packages/css/dist']);

    expect(wsu_masthead())->toStartWith('<div class="wsuheader">')
        ->and(wsu_university_footer())->toStartWith('<footer><div class="wsufooter">');

    wsu_reset();
});

it('renders a native masthead matching the Blade component', function () {
    // php/resources/views/components/masthead.blade.php and Masthead.vue are
    // the reference: same classes, same role="region" landmark rather than
    // <header>, since wsu_app_bar() already is one; see this function's own
    // doc comment.
    $html = wsu_masthead(['variant' => 'native']);

    expect($html)
        ->toStartWith('<div class="wsu-masthead" role="region" aria-label="University">')
        ->toContain('class="wsu-masthead__inner"')
        ->toContain('class="wsu-masthead__wordmark" href="https://wayne.edu/"')
        ->toContain('wsu-wordmark-reverse.svg')
        ->toContain('class="wsu-masthead__utility"')
        ->not->toContain('<header')
        ->not->toContain('wsuheader');
});

it('adds utility links and the wayne.edu search to a native masthead', function () {
    $html = wsu_masthead([
        'variant' => 'native',
        'links' => [['label' => 'My WSU', 'href' => 'https://my.wayne.edu/', 'icon' => 'user']],
        'search' => true,
    ]);

    expect($html)
        ->toContain('class="wsu-masthead__link" href="https://my.wayne.edu/"')
        ->toContain('My WSU')
        // Searches wayne.edu, not the application: a different action from
        // wsu_app_search(), on purpose.
        ->toContain('action="https://wayne.edu/search"')
        ->toContain('placeholder="Search wayne.edu"');
});

it('renders a native university footer matching the Blade component', function () {
    $html = wsu_university_footer([
        'variant' => 'native',
        'address' => ['5057 Woodward Avenue', 'Detroit, MI 48202'],
        'columns' => [
            ['heading' => 'About', 'links' => [['label' => 'About Wayne State', 'href' => 'https://wayne.edu/about/']]],
        ],
        'legal' => [['label' => 'Accessibility', 'href' => 'https://wayne.edu/accessibility/']],
        'copyright' => '© 2026 Wayne State University',
    ]);

    expect($html)
        ->toStartWith('<footer class="wsu-university-footer">')
        ->toContain('<address class="wsu-university-footer__address">5057 Woodward Avenue<br>Detroit, MI 48202</address>')
        ->toContain('href="https://wayne.edu/about/"')
        ->toContain('href="https://wayne.edu/accessibility/"')
        ->toContain('© 2026 Wayne State University')
        ->not->toContain('wsufooter');

    // The heading and its list name each other, the same pairing
    // UniversityFooter.vue's :aria-labelledby gives, so a screen reader
    // announcing "list, 1 item" also says which section it belongs to.
    preg_match('/id="([^"]+)"[^>]*>About</', $html, $headingMatch);
    $headingId = $headingMatch[1] ?? null;

    expect($headingId)->not->toBeNull()
        ->and($html)->toContain('aria-labelledby="'.$headingId.'"');
});

/* --------------------------------------------------------------- wsu_footer() mark */

it('defaults the footer mark to the themed div, matching Footer.vue', function () {
    $html = wsu_footer();

    expect($html)
        ->toContain('<div class="wsu-footer__mark" role="img" aria-label="Warrior Strong"></div>')
        ->not->toContain('<img');
});

it('hides the footer mark entirely when footer_mark is false', function () {
    $html = wsu_footer(['footer_mark' => false]);

    expect($html)->not->toContain('wsu-footer__mark');
});

it('renders a string footer_mark as a real img with alt, not the themed div', function () {
    // THE DEFECT: this only ever checked truthiness, so a caller passing the
    // URL that works on Footer.vue got the themed default mark instead, with
    // nothing anywhere saying so.
    $html = wsu_footer([
        'footer_mark' => 'https://example.wayne.edu/unit-lockup.svg',
        'footer_mark_alt' => 'College of Engineering',
    ]);

    expect($html)
        ->toContain('<div class="wsu-footer__mark">')
        ->toContain('<img src="https://example.wayne.edu/unit-lockup.svg" alt="College of Engineering">')
        // role and aria-label belong to the themed div standing in for an
        // image with no alt of its own; a real <img> already has one.
        ->not->toContain('role="img"')
        ->not->toContain('aria-label="College of Engineering"');
});

it('carries the release version in WSU_WAYNE_UI, matching package.json', function () {
    // The constant's own comment says it exists for detection and version
    // checks, and it shipped saying 2.0.0 through seven releases because the
    // bump ritual edited every package.json and no gate ever read this line.
    // A 2.0.7 acceptance run against the really published package found it.
    // Comparing against the root package.json makes the next bump fail here
    // until this file is bumped with it.
    $manifest = json_decode(
        (string) file_get_contents(dirname(__DIR__, 2).'/package.json'),
        true,
    );

    expect(WSU_WAYNE_UI)->toBe($manifest['version']);
});
