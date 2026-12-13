<?php

declare(strict_types=1);

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\MessageBag;
use Illuminate\Support\ViewErrorBag;
use Illuminate\View\ViewException;
use WSU\WayneUi\Breadcrumbs;

/*
|--------------------------------------------------------------------------
| Chrome
|--------------------------------------------------------------------------
*/

it('renders the internal shell as a complete document', function () {
    $html = $this->render('<x-wsu::app-shell>Content</x-wsu::app-shell>');

    expect($html)
        ->toStartWith('<!doctype html>')
        ->toContain('<html lang="en" data-wsu-sprite=')
        ->toContain('<meta name="viewport" content="width=device-width, initial-scale=1">')
        ->toContain('<title>Course Registration</title>')
        ->toContain('class="wsu-shell"')
        ->toContain('<main class="wsu-shell__main" id="main" tabindex="-1">')
        ->toContain('Content')
        ->toEndWith('</html>');
});

it('points data-wsu-sprite at the same URL every icon href resolves to', function () {
    // theme.js fetches whatever data-wsu-sprite says and rewrites a <use> that
    // points at that same URL. If the two are computed two different ways they
    // can drift, and the failure is every icon on the page rendering blank
    // with nothing in the console to explain why.
    $html = $this->render('<x-wsu::app-shell><x-wsu::icon name="menu" /></x-wsu::app-shell>');

    preg_match('/data-wsu-sprite="([^"]+)"/', $html, $sprite);
    preg_match('/<use href="([^"]+)#wsu-menu"\/>/', $html, $use);

    expect($sprite[1] ?? null)->not->toBeNull()
        ->and($sprite[1])->toBe($use[1] ?? null)
        ->and($sprite[1])->toEndWith('/vendor/wayne-ui/icons.svg');
});

it('reaches data-wsu-sprite from an absolute override in wayne-ui.assets.icons', function () {
    // This is the whole point: an application moving icons.svg to a CDN gets
    // wayne-ui-theme.js pointed at the same place without anything else
    // changing, so the fetch and the rewrite agree on where the sprite is.
    Config::set('wayne-ui.assets.icons', 'https://wayneui.apps.wayne.edu/icons.svg');

    $html = $this->render('<x-wsu::app-shell><x-wsu::icon name="menu" /></x-wsu::app-shell>');

    expect($html)
        ->toContain('data-wsu-sprite="https://wayneui.apps.wayne.edu/icons.svg"')
        ->toContain('<use href="https://wayneui.apps.wayne.edu/icons.svg#wsu-menu"/>');
});

it('never disables pinch zoom in the viewport meta', function () {
    // WCAG 1.4.4. maximum-scale / user-scalable=no is the most common mobile
    // accessibility defect there is, and it is invisible on a desktop.
    expect($this->render('<x-wsu::app-shell />'))
        ->not->toContain('maximum-scale')
        ->not->toContain('user-scalable');
});

it('puts the skip link first in the tab order', function () {
    $html = $this->render('<x-wsu::app-shell />');

    expect($html)->toContain('<body> <a class="wsu-skip-link" href="#main">Skip to main content</a>');
});

it('applies the stored theme before first paint', function () {
    // An external script, even a blocking one, is a round trip during which the
    // wrong theme is already on screen.
    expect($this->raw('<x-wsu::app-shell />'))
        ->toContain("localStorage.getItem('wsu-theme')")
        ->toContain("root.setAttribute('data-theme', dark ? 'wsu-dark' : 'wsu')");
});

it('adds no nonce attribute to the theme script when the application never asked Vite for one', function () {
    // The identical byte-for-byte concern the standalone path pins: a Blade
    // application with no Content-Security-Policy of its own, and therefore no
    // reason to have called Vite::useCspNonce(), must see the same bare
    // <script> tag this shell always emitted.
    expect($this->raw('<x-wsu::app-shell />'))->toContain('<script>');
});

it('carries the nonce Vite::useCspNonce() minted onto the theme script, escaped', function () {
    // Laravel's own per-response nonce facility, not a prop threaded onto
    // every <x-wsu::app-shell> by hand: an application calls this once,
    // typically in the middleware that also sets the response header, and
    // every inline tag on the page agrees on the value without being told.
    Vite::useCspNonce('R4nd0m+Value/==');

    $html = $this->raw('<x-wsu::app-shell />');

    expect($html)->toContain('<script nonce="R4nd0m+Value/==">')
        ->and(substr_count($html, '<script nonce='))->toBe(1);
});

it('escapes a Vite nonce before writing it onto the theme script', function () {
    // Vite::useCspNonce() accepts any string; nothing about the facade
    // guarantees it never carries something an attacker chose. This is the
    // same escaping the standalone path's wsu_theme_script() applies, so a
    // Blade page and a raw PHP page fail the same way, not two different ones.
    Vite::useCspNonce('"><script>alert(1)</script>');

    $html = $this->raw('<x-wsu::app-shell />');

    expect($html)
        ->not->toContain('"><script>alert(1)</script>')
        ->toContain('&quot;&gt;&lt;script&gt;');
});

it('threads the same Vite nonce through the shell and nowhere else on the page', function () {
    // The module script that loads wayne-ui-theme.js is matched by the CDN
    // host or the application's own origin already on script-src, the same
    // way any other non-inline script is; a nonce only has to sit on a
    // script with no src, because that is the one kind a host expression
    // cannot cover.
    Vite::useCspNonce('abc123');

    $html = $this->raw('<x-wsu::app-shell />');

    expect($html)
        ->toContain('<script nonce="abc123">')
        ->and($html)->not->toContain('wayne-ui-theme.js" nonce=')
        ->and(substr_count($html, 'nonce="abc123"'))->toBe(1);
});

it('loads the theme runtime whether or not the Vite asset strategy is enabled', function () {
    // THE 2.x DEFECT: this used to be @unless ($wsuVite), on the assumption
    // that a Vite-enabled application would import the runtime itself. Nothing
    // did, wayne-ui:install never touches resources/js/app.js, so a Blade
    // application with a vite.config.js, which is what `laravel new` produces
    // by default, got no WayneUI JavaScript at all: the theme toggle, the
    // drawer and the error summary's autofocus were all inert.
    Config::set('wayne-ui.vite.enabled', false);
    expect($this->raw('<x-wsu::app-shell />'))
        ->toContain('<script type="module" src="http://localhost/vendor/wayne-ui/wayne-ui-theme.js"></script>');

    // @vite() needs either a manifest or a running dev server; a "hot" file is
    // how Laravel spots the latter, and is the least invasive way to exercise
    // the Vite branch here without shipping a built manifest.json into the
    // test fixtures.
    $hotFile = public_path('hot');
    file_put_contents($hotFile, 'http://localhost:5173');

    try {
        Config::set('wayne-ui.vite.enabled', true);
        expect($this->raw('<x-wsu::app-shell />'))
            ->toContain('<script type="module" src="http://localhost/vendor/wayne-ui/wayne-ui-theme.js"></script>');
    } finally {
        @unlink($hotFile);
    }
});

it('renders one compact bar for the internal template', function () {
    $html = $this->render('<x-wsu::app-bar brand="Course Registration" />');

    expect($html)
        ->toContain('class="wsu-app-bar wsu-app-bar--compact"')
        ->toContain('class="wsu-app-bar__mark"')
        ->toContain('class="wsu-app-bar__divider" aria-hidden="true"')
        ->toContain('>Course Registration</a>')
        // The inline field, plus the narrow-viewport toggle and row.
        ->toContain('class="wsu-app-bar__search"')
        ->toContain('data-wsu-search-toggle="app-search-row"')
        ->toContain('id="app-search-row" hidden');
});

it('drops the shield and uses the expanding search on the public template', function () {
    Config::set('wayne-ui.template', 'public');

    $html = $this->render('<x-wsu::app-bar brand="Course Catalog" />');

    expect($html)
        ->toContain('class="wsu-app-bar"')
        ->not->toContain('wsu-app-bar--compact')
        // The official masthead already carries a WSU mark; a second one is noise.
        ->not->toContain('wsu-app-bar__mark')
        ->toContain('wsu-app-bar__search--expandable')
        ->toContain('data-wsu-search-expand')
        ->toContain('class="wsu-app-bar__search-trigger"');
});

it('gives a nav item icon the same class AppBar.vue does, so it renders at the same size', function () {
    // The class is read from the contract, the same value AppBar.vue's test
    // asserts, so the two paths cannot settle on different answers. Before
    // this, Blade drew a bare wsu-icon: 1.25em at full strength beside Vue's
    // 1.15em at 0.85, on the same bar.
    $contract = json_decode(
        (string) file_get_contents(dirname(__DIR__, 3).'/contract/markup-contract.json'),
        true,
        512,
        JSON_THROW_ON_ERROR,
    );
    $class = $contract['decisions']['appBarItemIcon']['class'];

    $html = $this->render(<<<'BLADE'
        <x-wsu::app-bar brand="Course Registration" :nav="[
            ['label' => 'Select courses', 'url' => '/courses', 'icon' => 'clipboard-list'],
            ['label' => 'Catalog', 'url' => '/catalog'],
        ]" />
        BLADE);

    preg_match_all('/<a class="wsu-app-bar__item"[^>]*>(.*?)<\/a>/s', $html, $items);

    expect($items[1])->toHaveCount(2)
        ->and($items[1][0])->toContain('<svg class="wsu-icon '.$class.'" aria-hidden="true">')
        ->and($items[1][0])->toContain('#wsu-clipboard-list"')
        // An item without an icon gets no glyph and no empty placeholder.
        ->and($items[1][1])->not->toContain('<svg');
});

it('flips the whole chrome with one template key', function () {
    Config::set('wayne-ui.template', 'public');

    $html = $this->render('<x-wsu::app-shell />');

    expect($html)
        ->toContain('wayne-ui-official.css')      // stylesheet bundle
        ->toContain('wsu-shield.svg')             // favicon
        ->toContain('<div class="wsuheader">')    // official masthead
        ->toContain('<div class="wsufooter">');   // official footer
});

it('does not wrap the official masthead in its own header landmark', function () {
    // <x-wsu::app-bar> is already a <header>, and it renders directly below
    // this on the public template. Wrapping the masthead in a second one
    // gives the page two banners where a page may only have one.
    $html = $this->raw('<x-wsu::masthead />');

    expect(trim($html))
        ->toStartWith('<div class="wsuheader">')
        ->not->toContain('<header');
});

it('renders exactly one header on the public shell, not one for the masthead and one for the bar', function () {
    // <x-wsu::masthead> and <x-wsu::app-bar> each rendering correctly on
    // their own does not guarantee the shell that composes them together
    // makes sense: this is the assertion that would have caught two
    // banners without a browser.
    Config::set('wayne-ui.template', 'public');

    $html = $this->render('<x-wsu::app-shell />');

    expect(substr_count($html, '<header'))->toBe(1);
});

it('uses the internal bundle, favicon and compact footer by default', function () {
    $html = $this->render('<x-wsu::app-shell />');

    expect($html)
        ->toContain('/vendor/wayne-ui/wayne-ui.css')
        ->toContain('wsu-wordmark.svg')
        ->toContain('class="wsu-footer"')
        ->not->toContain('wsuheader');
});

it('gives every default footer link a real href, the config key Footer.vue actually reads', function () {
    // config('wayne-ui.footer.links') used to carry 'url'; Footer.vue binds
    // link.href, the same mismatch bd739e2 fixed for the primary nav and
    // a696ea4 fixed for breadcrumbs. Confirmed by mounting Footer.vue with
    // this exact config shape: every anchor rendered with no href at all.
    $html = $this->render('<x-wsu::footer />');

    expect($html)
        ->toContain('href="https://wayne.edu/"')
        ->toContain('href="https://tech.wayne.edu/"')
        ->toContain('href="https://wayne.edu/accessibility/"')
        ->toContain('href="https://wayne.edu/policies"');
});

it('still resolves a footer link published under the old url key', function () {
    // An application that published wayne-ui.php before the config moved from
    // 'url' to 'href' must not go dark on upgrade.
    $html = $this->render('<x-wsu::footer :links="$links" />', [
        'links' => [['label' => 'Legacy', 'url' => 'https://example.wayne.edu/legacy']],
    ]);

    expect($html)->toContain('href="https://example.wayne.edu/legacy"');
});

it('defaults the footer mark to the themed div, matching Footer.vue', function () {
    $html = $this->render('<x-wsu::footer />');

    expect($html)
        ->toContain('<div class="wsu-footer__mark" role="img" aria-label="Warrior Strong"></div>')
        ->not->toContain('<img');
});

it('hides the footer mark entirely when mark is false', function () {
    $html = $this->render('<x-wsu::footer :mark="false" />');

    expect($html)->not->toContain('wsu-footer__mark');
});

it('renders a string mark as a real img with alt, not the themed div', function () {
    // THE DEFECT: footer.blade.php declared 'mark' => true and only checked
    // @if($mark), so a caller passing the URL that works on Footer.vue got
    // the themed default mark instead, silently, with no error and nothing
    // visually different from having passed nothing at all.
    $html = $this->render(
        '<x-wsu::footer mark="https://example.wayne.edu/unit-lockup.svg" mark-alt="College of Engineering" />'
    );

    expect($html)
        ->toContain('<div class="wsu-footer__mark">')
        ->toContain('<img src="https://example.wayne.edu/unit-lockup.svg" alt="College of Engineering">')
        // role and aria-label belong to the themed div standing in for an
        // image with no alt of its own; a real <img> already has one.
        ->not->toContain('role="img"')
        ->not->toContain('aria-label="College of Engineering"');
});

it('gives every university footer column and legal link a real href', function () {
    // config('wayne-ui.university_footer.columns'/'legal') used to carry
    // 'url'; UniversityFooter.vue binds link.href on both. Confirmed by
    // mounting with this exact config shape: every column and legal anchor
    // rendered with no href.
    $html = $this->render('<x-wsu::university-footer variant="native" />');

    expect($html)
        ->toContain('href="https://wayne.edu/about/"')
        ->toContain('href="https://academica.aws.wayne.edu/"')
        ->toContain('href="https://wayne.edu/accessibility/"')
        ->toContain('href="https://wayne.edu/policies"');
});

it('gives every masthead utility link a real href', function () {
    // Masthead links are page-authored, not config-driven, but the shape a
    // page hands both Blade and Masthead.vue has to agree the same way.
    // Masthead.vue binds link.href; the native Blade variant used to read
    // 'url'. Confirmed by mounting Masthead.vue with a {label, url} array:
    // the utility links rendered with no href.
    $html = $this->render('<x-wsu::masthead variant="native" :links="$links" />', [
        'links' => [['label' => 'My WSU', 'href' => 'https://my.wayne.edu/']],
    ]);

    expect($html)->toContain('href="https://my.wayne.edu/"');
});

it('emits the drawer attributes theme.js drives', function () {
    Config::set('wayne-ui.sidebar.items', [
        ['heading' => 'Registration', 'items' => [['label' => 'Select courses', 'url' => '/courses']]],
    ]);

    $html = $this->render('<x-wsu::app-shell />');

    expect($html)
        ->toContain('data-wsu-drawer-toggle="app-sidebar"')
        ->toContain('data-wsu-drawer-backdrop="app-sidebar" hidden')
        ->toContain('data-wsu-drawer-close')
        ->toContain('id="app-sidebar" aria-label="Sections" hidden tabindex="-1"')
        ->toContain('class="wsu-shell wsu-shell--sidebar"');
});

it('labels each sidebar list with its heading', function () {
    $html = $this->render('<x-wsu::sidebar-nav :items="$items" />', [
        'items' => [
            ['heading' => 'Registration', 'items' => [
                ['label' => 'Select courses', 'url' => '/courses', 'icon' => 'clipboard-list'],
                ['label' => 'My schedule', 'url' => '/schedule', 'icon' => 'calendar'],
            ]],
        ],
    ]);

    expect($html)
        ->toContain('<p class="wsu-sidebar__heading" id="nav-registration">Registration</p>')
        ->toContain('<ul class="wsu-sidebar__list" aria-labelledby="nav-registration">')
        ->toContain('class="wsu-sidebar__link" href="/courses"')
        ->toContain('#wsu-clipboard-list');
});

it('nests one level with the sublist class', function () {
    $html = $this->render('<x-wsu::sidebar-nav :items="$items" />', [
        'items' => [[
            'label' => 'Records', 'url' => '/records',
            'items' => [['label' => 'Transcripts', 'url' => '/records/transcripts']],
        ]],
    ]);

    expect($html)->toContain('wsu-sidebar__sublist');
});

it('marks the current sidebar link with aria-current, not a css class', function () {
    Route::get('/courses', fn () => $this->render('<x-wsu::sidebar-nav :items="$items" />', [
        'items' => [['label' => 'Select courses', 'url' => '/courses', 'route' => 'courses.index']],
    ]))->name('courses.index');

    $response = $this->get('/courses');

    $response->assertSee('aria-current="page"', false);
    $response->assertDontSee('class="wsu-sidebar__link active"', false);
});

it('shows the environment ribbon in words and not by colour alone', function () {
    Config::set('wayne-ui.environment.ribbon', true);

    $html = $this->render('<x-wsu::env-ribbon />');

    expect($html)
        ->toContain('class="wsu-env-ribbon" role="status"')
        ->toContain('Testing. Data here is not real')
        ->toContain('#wsu-triangle-alert');
});

it('hides the environment ribbon in production', function () {
    Config::set('wayne-ui.environment.ribbon', true);
    app()['env'] = 'production';

    expect($this->render('<x-wsu::env-ribbon />'))->toBe('');
});

it('renders the page header from the breadcrumb heading', function () {
    app(Breadcrumbs::class)->pushAsHeading('Select courses')->setSubheading('Winter 2027');

    expect($this->render('<x-wsu::page-header />'))
        ->toContain('<h1 class="wsu-page-header__title">Select courses</h1>')
        ->toContain('<p class="wsu-page-header__subtitle">Winter 2027</p>');
});

it('renders page header actions in their own region', function () {
    $html = $this->render(<<<'BLADE'
        <x-wsu::page-header title="Select courses">
            <x-slot:actions><x-wsu::button variant="primary" icon="plus">Add course</x-wsu::button></x-slot:actions>
        </x-wsu::page-header>
    BLADE);

    expect($html)
        ->toContain('class="wsu-page-header__actions"')
        ->toContain('class="wsu-btn wsu-btn--primary"');
});

it('renders no heading at all for actions with no title, rather than an empty one', function () {
    // The block rendered whenever there was a title OR actions, but the
    // heading itself rendered unconditionally inside it: actions with no
    // title used to produce an empty <h1>.
    $html = $this->render(<<<'BLADE'
        <x-wsu::page-header>
            <x-slot:actions><x-wsu::button variant="primary" icon="plus">Add course</x-wsu::button></x-slot:actions>
        </x-wsu::page-header>
    BLADE);

    expect($html)
        ->not->toContain('<h1')
        ->toContain('class="wsu-page-header__actions"');
});

/*
|--------------------------------------------------------------------------
| Components
|--------------------------------------------------------------------------
*/

it('gives every alert variant an icon as well as a colour', function (string $variant, string $icon) {
    expect($this->render("<x-wsu::alert variant=\"{$variant}\" title=\"T\">Body</x-wsu::alert>"))
        ->toContain("wsu-alert--{$variant}")
        ->toContain("#wsu-{$icon}")
        ->toContain('class="wsu-alert__title">T</p>');
})->with([
    ['info', 'info'],
    ['success', 'circle-check'],
    ['warning', 'triangle-alert'],
    ['danger', 'circle-alert'],
]);

it('uses role=status for alerts and role=alert only when asked', function () {
    expect($this->render('<x-wsu::alert>Body</x-wsu::alert>'))->toContain('role="status"')
        ->and($this->render('<x-wsu::alert assertive>Body</x-wsu::alert>'))->toContain('role="alert"');
});

it('renders a button as a button and a link as a link', function () {
    expect($this->render('<x-wsu::button variant="primary">Save</x-wsu::button>'))
        ->toContain('<button class="wsu-btn wsu-btn--primary" type="button"')
        ->and($this->render('<x-wsu::button href="/courses">Courses</x-wsu::button>'))
        ->toContain('<a class="wsu-btn wsu-btn--ghost" href="/courses">');
});

it('defaults buttons to type=button so a Cancel never submits its form', function () {
    expect($this->render('<x-wsu::button>Cancel</x-wsu::button>'))->toContain('type="button"');
});

it('refuses to render an icon-only button with no accessible name', function () {
    $this->render('<x-wsu::button icon-only icon="plus" />');
    // Blade wraps a template-time exception in a ViewException; the message is
    // what the developer reads, so that is what is asserted.
})->throws(ViewException::class, 'must be given a `label`');

it('names an icon-only button when given a label', function () {
    expect($this->render('<x-wsu::button icon-only icon="plus" label="Add course" />'))
        ->toContain('wsu-btn--icon')
        ->toContain('<span class="wsu-sr-only">Add course</span>');
});

it('renders a shortcut as a real <kbd>, not a styled span', function () {
    expect($this->render('<x-wsu::kbd>Esc</x-wsu::kbd>'))
        ->toContain('<kbd class="wsu-kbd">Esc</kbd>');
});

it('never lets a status dot carry its status by colour alone', function () {
    $html = $this->render('<x-wsu::status-dot variant="success">Registration open</x-wsu::status-dot>');

    expect($html)
        ->toContain('wsu-status-dot wsu-status-dot--success')
        ->toContain('<span class="wsu-status-dot__dot" aria-hidden="true"></span>')
        ->toContain('Registration open');
});

it('renders a divider as a labelled separator rather than a bare <hr>', function () {
    expect($this->render('<x-wsu::divider>Saved plans</x-wsu::divider>'))
        ->toContain('wsu-divider')
        ->toContain('role="separator"')
        ->toContain('Saved plans')
        ->not->toContain('<hr');

    expect($this->render('<x-wsu::divider vertical>Saved plans</x-wsu::divider>'))
        ->toContain('wsu-divider--vertical')
        ->toContain('aria-orientation="vertical"');
});

it('names what a progress bar is a percentage of, not only the percentage', function () {
    $html = $this->render(
        '<x-wsu::progress :value="12" :max="15" label="Credits enrolled toward the 15 required" />'
    );

    expect($html)
        ->toContain('wsu-progress wsu-progress--brand')
        ->toContain('value="12"')
        ->toContain('max="15"')
        ->toContain('aria-label="Credits enrolled toward the 15 required"');
});

it('refuses to render a progress bar with no accessible name', function () {
    $this->render('<x-wsu::progress :value="12" />');
})->throws(ViewException::class, 'must be given a `label`');

it('never lets a loading state carry its meaning by motion alone', function () {
    $html = $this->render('<x-wsu::loading label="Saving changes…" />');

    expect($html)
        ->toContain('wsu-loading wsu-loading--brand')
        ->toContain('role="status"')
        ->toContain('<span class="wsu-loading__spinner" aria-hidden="true"></span>')
        ->toContain('Saving changes…');
});

it('refuses to render a loading state with no accessible name', function () {
    $this->render('<x-wsu::loading />');
})->throws(ViewException::class, 'must be given a `label`');

it('gives every toast variant an icon, a word and a real dismiss button', function (string $variant, string $icon, string $role, string $word) {
    $html = $this->render(<<<BLADE
        <x-wsu::toast variant="{$variant}" title="Course added">CSC 2110 is on your schedule.</x-wsu::toast>
    BLADE);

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
    $html = $this->render(<<<'BLADE'
        <x-wsu::toasts>
            <x-wsu::toast variant="success" title="Course added">CSC 2110 is on your schedule.</x-wsu::toast>
        </x-wsu::toasts>
    BLADE);

    expect($html)
        ->toContain('class="wsu-toasts"')
        ->toContain('role="region"')
        ->toContain('aria-label="Notifications"')
        ->toContain('wsu-toast wsu-alert--success');
});

it('draws a skeleton as decoration and announces it once', function () {
    $html = $this->render('<x-wsu::skeleton width="60%" height="1.5rem" />');

    expect($html)
        ->toContain('class="wsu-skeleton" aria-hidden="true" style="display:block;inline-size:60%;block-size:1.5rem"')
        ->toContain('<span class="wsu-sr-only" role="status">Loading</span>');
});

it('stays silent on every skeleton after the first in a group', function () {
    expect($this->render('<x-wsu::skeleton label="" />'))
        ->not->toContain('wsu-sr-only');
});

it('names the person in aria-label when an avatar has only initials to show', function () {
    expect($this->render('<x-wsu::avatar name="Jane Rivera" size="sm" />'))
        ->toContain('wsu-avatar wsu-avatar--sm')
        ->toContain('role="img"')
        ->toContain('aria-label="Jane Rivera"')
        ->toContain('JR');
});

it('names the person in alt, and carries no redundant role, when an avatar has a photo', function () {
    $html = $this->render('<x-wsu::avatar name="Jane Rivera" src="/jane.jpg" />');

    expect($html)
        ->toContain('<img class="wsu-avatar__image" src="/jane.jpg" alt="Jane Rivera">')
        ->not->toContain('role="img"');
});

it('refuses to render an avatar that identifies nobody', function () {
    $this->render('<x-wsu::avatar />');
})->throws(ViewException::class, 'must be given a `name`');

it('renders a timeline as an ordered list with a decorative marker per entry', function () {
    $html = $this->render(<<<'BLADE'
        <x-wsu::timeline :items="[
            ['time' => 'Jan 11', 'datetime' => '2027-01-11', 'title' => 'First day of class'],
            ['time' => 'Apr 26', 'datetime' => '2027-04-26', 'title' => 'Final exam'],
        ]" />
    BLADE);

    expect($html)
        ->toContain('<ol class="wsu-timeline">')
        ->toContain('<span class="wsu-timeline__marker" aria-hidden="true"></span>')
        ->toContain('<time class="wsu-timeline__time" datetime="2027-01-11">Jan 11</time>')
        ->toContain('<p class="wsu-timeline__title">First day of class</p>')
        ->toContain('datetime="2027-04-26">Apr 26</time>');
});

it('renders an accordion as native details and summary, open only where asked', function () {
    $html = $this->render(<<<'BLADE'
        <x-wsu::accordion :items="[
            ['id' => 'hold', 'summary' => 'Why do I have an advising hold?', 'open' => true],
            ['id' => 'closed', 'summary' => 'Can I register for a closed section?'],
        ]">
            <x-slot:hold>First answer.</x-slot:hold>
            <x-slot:closed>Second answer.</x-slot:closed>
        </x-wsu::accordion>
    BLADE);

    expect($html)
        ->toContain('<div class="wsu-accordion">')
        ->toContain('<details class="wsu-accordion__item" open>')
        ->toContain('Why do I have an advising hold?')
        ->toContain('First answer.')
        ->toContain('Second answer.')
        // The second item carries no `open`, and a bare substring match on
        // "<details class=\"wsu-accordion__item\">" would also match the first
        // item's own opening tag before its "open" attribute, so the closed
        // item is confirmed by counting rather than by another toContain.
        ->and(substr_count($html, '<details class="wsu-accordion__item" open>'))->toBe(1)
        ->and(substr_count($html, '<details class="wsu-accordion__item">'))->toBe(1);
});

it('renders a chat as an ordered list, the sender always named in real text', function () {
    $html = $this->render(<<<'BLADE'
        <x-wsu::chat label="Conversation with your advisor" :items="[
            ['from' => 'received', 'name' => 'Pat Nguyen', 'time' => '9:14 AM', 'datetime' => '2026-11-02T09:14', 'message' => 'Which did you want to do?'],
            ['from' => 'sent', 'name' => 'You', 'time' => '9:20 AM', 'datetime' => '2026-11-02T09:20', 'message' => 'Approve the overload, please.', 'status' => 'Delivered'],
        ]" />
    BLADE);

    expect($html)
        ->toContain('<ol class="wsu-chat" aria-live="polite" aria-label="Conversation with your advisor">')
        ->toContain('<span class="wsu-chat__name">Pat Nguyen</span>')
        ->toContain('<time class="wsu-chat__time" datetime="2026-11-02T09:14">9:14 AM</time>')
        ->toContain('wsu-chat__message--sent')
        ->toContain('<span class="wsu-chat__status">Delivered</span>');
});

it('renders a code block with a copy button and no script of its own', function () {
    $html = $this->render(<<<'BLADE'
        <x-wsu::code-block lang="webcal" label="calendar subscription link"
            code="webcal://calendar.wayne.edu/registration/ee6515.ics" />
    BLADE);

    expect($html)
        ->toContain('data-wsu-codeblock data-wsu-codeblock-label="calendar subscription link"')
        ->toContain('<span class="wsu-codeblock__lang">webcal</span>')
        ->toContain('data-wsu-codeblock-copy')
        ->toContain('data-wsu-codeblock-state="idle"')
        ->toContain('data-wsu-codeblock-state="copied" hidden')
        ->toContain('data-wsu-codeblock-state="failed" hidden')
        ->toContain('role="status" data-wsu-codeblock-status')
        ->toContain('<pre class="wsu-codeblock__pre" tabindex="0" role="region" aria-label="calendar subscription link">')
        ->toContain('webcal://calendar.wayne.edu/registration/ee6515.ics')
        ->not->toContain('<script');
});

it('renders a browser frame with an aria-hidden toolbar around the slot content', function () {
    $html = $this->render(<<<'BLADE'
        <x-wsu::browser url="reg.wayne.edu/schedule">
            <p class="wsu-prose">Winter 2027</p>
        </x-wsu::browser>
    BLADE);

    expect($html)
        ->toContain('<div class="wsu-browser">')
        ->toContain('<div class="wsu-browser__bar" aria-hidden="true">')
        ->toContain('<span class="wsu-browser__url">reg.wayne.edu/schedule</span>')
        ->toContain('Winter 2027');
});

it('renders a window frame whose title stays out of the aria-hidden dots', function () {
    $html = $this->render(<<<'BLADE'
        <x-wsu::window title="ee6515.ics">
            <p class="wsu-prose">Registration closes 8 November.</p>
        </x-wsu::window>
    BLADE);

    expect($html)
        ->toContain('<span class="wsu-window__dots" aria-hidden="true"></span>')
        ->toContain('<span class="wsu-window__title">ee6515.ics</span>')
        ->not->toContain('wsu-window__title" aria-hidden')
        ->toContain('Registration closes 8 November.');
});

it('renders a phone frame labelled as a group rather than hidden outright', function () {
    $html = $this->render(<<<'BLADE'
        <x-wsu::phone>
            <p class="wsu-prose">Next class: CSC 2110 at 10:30</p>
        </x-wsu::phone>
    BLADE);

    expect($html)
        ->toContain('role="group" aria-label="Phone preview"')
        ->toContain('<span class="wsu-phone__notch" aria-hidden="true"></span>')
        ->toContain('Next class: CSC 2110 at 10:30');
});

it('renders a terminal transcript with an aria-hidden prompt and no copy button', function () {
    $html = $this->render(<<<'BLADE'
        <x-wsu::terminal label="Subscribing to the calendar feed" :lines="[
            ['prompt' => '$', 'text' => 'curl -O webcal://calendar.wayne.edu/registration/ee6515.ics'],
            ['prompt' => '>', 'text' => 'Done.'],
        ]" />
    BLADE);

    expect($html)
        ->toContain('<pre class="wsu-terminal" tabindex="0" role="region" aria-label="Subscribing to the calendar feed">')
        ->toContain('<span class="wsu-terminal__prompt" aria-hidden="true">$</span>curl -O webcal://calendar.wayne.edu/registration/ee6515.ics')
        ->toContain('<span class="wsu-terminal__prompt" aria-hidden="true">&gt;</span>Done.')
        ->not->toContain('<button')
        ->not->toContain('wsu-codeblock');
});

it('renders a countdown labelled by its own sentence, with a pause control and no script of its own', function () {
    $html = $this->render(
        '<x-wsu::countdown target="2027-11-08T23:59:00-05:00" label="Registration closes in" subject="Registration" />'
    );

    expect($html)
        ->toContain('data-wsu-countdown data-wsu-countdown-target="2027-11-08T23:59:00-05:00" data-wsu-countdown-label="Registration"')
        ->toContain('<p class="wsu-countdown__label" id="countdown-registration-closes-in-label">Registration closes in</p>')
        ->toContain('role="timer"')
        ->toContain('aria-live="off"')
        ->toContain('aria-labelledby="countdown-registration-closes-in-label"')
        ->toContain('data-wsu-countdown-days')
        ->toContain('data-wsu-countdown-pause')
        ->toContain('aria-pressed="false"')
        ->toContain('data-wsu-countdown-pause-state="paused" hidden')
        ->toContain('role="status" data-wsu-countdown-status')
        ->not->toContain('<script');
});

it('refuses to render a countdown with no target', function () {
    $this->render('<x-wsu::countdown label="Registration closes in" />');
})->throws(ViewException::class, 'must be given a `target`');

it('gives two countdowns labelled the same thing different ids so aria-labelledby cannot collide', function () {
    $html = $this->render(<<<'BLADE'
        <x-wsu::countdown target="2027-11-08T23:59:00-05:00" label="Closes in" />
        <x-wsu::countdown target="2027-01-18T23:59:00-05:00" label="Closes in" />
    BLADE);

    preg_match_all('/<p class="wsu-countdown__label" id="([^"]+)"/', $html, $ids);

    expect($ids[1])->toHaveCount(2)->and($ids[1][0])->not->toBe($ids[1][1]);
});

it('rotates a list of facts, every one present, only the first marked active, with a pause control', function () {
    $html = $this->render(<<<'BLADE'
        <x-wsu::text-rotate label="Announcements" :items="[
            '2 seats just opened in CSC 2110.',
            'Advising hours are extended through Friday.',
        ]" />
    BLADE);

    expect($html)
        ->toContain('data-wsu-rotate data-wsu-rotate-interval="5000"')
        ->toContain('<p class="wsu-rotator__label" id="rotate-announcements-label">Announcements</p>')
        ->toContain('aria-labelledby="rotate-announcements-label"')
        ->toContain('<li class="wsu-rotator__item" data-wsu-rotate-active>2 seats just opened in CSC 2110.</li>')
        ->toContain('<li class="wsu-rotator__item">Advising hours are extended through Friday.</li>')
        ->toContain('data-wsu-rotate-pause')
        ->toContain('aria-pressed="false"')
        ->not->toContain('<script');
});

it('makes a table scroller reachable from the keyboard and names it', function () {
    $html = $this->render(<<<'BLADE'
        <x-wsu::table caption="Available courses">
            <tr><th scope="row">CSC 2110</th><td>Computer Science I</td></tr>
        </x-wsu::table>
    BLADE);

    expect($html)
        ->toContain('<div class="wsu-table-wrap" tabindex="0" role="region" aria-labelledby="table-available-courses-caption">')
        ->toContain('<caption id="table-available-courses-caption">Available courses</caption>')
        ->toContain('class="wsu-table wsu-table--zebra"');
});

it('gives two tables with the same caption different ids so aria-labelledby cannot collide', function () {
    // The id is a slug of the caption, so two tables captioned the same way
    // derived the same id, and both regions' aria-labelledby resolved to
    // whichever caption came first in the DOM.
    $html = $this->render(<<<'BLADE'
        <x-wsu::table caption="Open sections"><tr><td>1</td></tr></x-wsu::table>
        <x-wsu::table caption="Open sections"><tr><td>2</td></tr></x-wsu::table>
    BLADE);

    preg_match_all('/<table[^>]*\bid="([^"]+)"/', $html, $ids);
    preg_match_all('/aria-labelledby="([^"]+)"/', $html, $labelledBy);

    expect($ids[1])->toHaveCount(2)
        ->and($ids[1][0])->not->toBe($ids[1][1])
        ->and($labelledBy[1])->toBe([$ids[1][0].'-caption', $ids[1][1].'-caption']);
});

it('gives two cards with the same title different heading ids', function () {
    // Same shape as the table above: the id is a slug of the title, so two
    // cards titled the same thing derived the same heading id, and a
    // landmark inside the second card pointed at the first card's heading.
    $html = $this->render(<<<'BLADE'
        <x-wsu::card title="Details">First</x-wsu::card>
        <x-wsu::card title="Details">Second</x-wsu::card>
    BLADE);

    preg_match_all('/<h2 class="wsu-card__title" id="([^"]+)"/', $html, $ids);

    expect($ids[1])->toHaveCount(2)
        ->and($ids[1][0])->toBe('card-details')
        ->and($ids[1][1])->not->toBe($ids[1][0]);
});

it('marks the current pagination link and leaves disabled ends unfocusable', function () {
    $html = $this->render('<x-wsu::pagination :links="$links" />', [
        'links' => [
            ['url' => null, 'label' => '&laquo; Previous', 'active' => false],
            ['url' => '/?page=1', 'label' => '1', 'active' => true],
            ['url' => '/?page=2', 'label' => '2', 'active' => false],
        ],
    ]);

    expect($html)
        ->toContain('aria-current="page"')
        ->toContain('<span class="wsu-pagination__link" aria-disabled="true">')
        ->toContain('Previous page')
        // The raw entity label must never reach the page.
        ->not->toContain('&laquo;');
});

it('reads a stat label before its value', function () {
    $html = $this->render('<x-wsu::stat label="Credits enrolled" value="12" />');

    expect($html)->toContain(
        '<span class="wsu-stat__label">Credits enrolled</span> <span class="wsu-stat__value">12</span>'
    );
});

it('announces an empty state', function () {
    expect($this->render('<x-wsu::empty-state icon="book-open" message="No saved course plans yet." />'))
        ->toContain('class="wsu-empty" role="status"')
        ->toContain('class="wsu-icon wsu-icon--lg"')
        ->toContain('No saved course plans yet.');
});

it('uses a native dialog so focus trapping and Escape come from the browser', function () {
    $html = $this->render('<x-wsu::dialog id="confirm" title="Drop this course?">Body</x-wsu::dialog>');

    expect($html)
        ->toContain('<dialog class="wsu-dialog" id="confirm" aria-labelledby="confirm-title">')
        ->toContain('<form method="dialog">')
        ->toContain('id="confirm-title">Drop this course?</h2>');
});

it('renders link tabs with aria-current rather than a fake tab widget', function () {
    $html = $this->render('<x-wsu::tabs :items="$items">Panel</x-wsu::tabs>', [
        'items' => [
            ['label' => 'Open', 'url' => '/open', 'current' => true],
            ['label' => 'Closed', 'url' => '/closed'],
        ],
    ]);

    expect($html)
        ->toContain('class="wsu-tabs__list" aria-label="Sections"')
        ->toContain('aria-current="page"')
        ->not->toContain('role="tab"');
});

it('renders every panel of the scripted tabs, handed to the shared runtime', function () {
    $html = $this->render(
        '<x-wsu::tabs :items="$items" label="Course details" js>'
        .'<x-slot:schedule>Monday and Wednesday</x-slot:schedule>'
        .'<x-slot:prerequisites>CSC 1100</x-slot:prerequisites>'
        .'</x-wsu::tabs>',
        [
            'items' => [
                ['id' => 'schedule', 'label' => 'Schedule'],
                ['id' => 'prerequisites', 'label' => 'Prerequisites'],
            ],
        ]
    );

    // The wrapper hands itself to the shared runtime; nothing here wires the
    // keyboard pattern itself, because packages/css/src/theme.js already does.
    expect($html)->toContain('class="wsu-tabs" data-wsu-tabs');

    expect($html)
        ->toContain('role="tablist" aria-label="Course details"')
        ->toContain('id="tab-schedule"')
        ->toContain('aria-controls="panel-schedule"')
        ->toContain('aria-selected="true"')
        ->toContain('id="tab-prerequisites"')
        ->toContain('aria-selected="false"');

    // Both panels are in the document, so the widget works without a network
    // round trip and the unselected one is hidden rather than absent.
    expect($html)
        ->toContain('id="panel-schedule"')
        ->toContain('Monday and Wednesday')
        ->toContain('id="panel-prerequisites"')
        ->toContain('CSC 1100');

    expect(preg_match('/id="panel-prerequisites"[^>]*hidden/', $html))->toBe(1);
    expect(preg_match('/id="panel-schedule"[^>]*hidden/', $html))->toBe(0);
});

it('renders a carousel with its dots handed to the shared runtime, and no autoplay', function () {
    $html = $this->render(
        '<x-wsu::carousel :slides="$slides" label="Campus highlights">'
        .'<x-slot:aid>The priority deadline for Fall 2027 is March 1.</x-slot:aid>'
        .'<x-slot:advising>Advising is open until 7 PM on Tuesdays this month.</x-slot:advising>'
        .'</x-wsu::carousel>',
        [
            'slides' => [
                ['id' => 'aid', 'label' => 'Apply for financial aid'],
                ['id' => 'advising', 'label' => 'Extended advising hours'],
            ],
        ]
    );

    // The wrapper hands itself to the shared runtime; the dots' keyboard
    // pattern is packages/css/src/theme.js's initCarousels(), not a script
    // this component carries.
    expect($html)->toContain('class="wsu-carousel" data-wsu-carousel role="region" aria-roledescription="carousel" aria-label="Campus highlights"');

    expect($html)
        ->toContain('role="tablist" aria-label="Slides in Campus highlights"')
        ->toContain('id="carousel-tab-aid"')
        ->toContain('aria-controls="carousel-panel-aid"')
        ->toContain('aria-selected="true"')
        ->toContain('id="carousel-tab-advising"')
        ->toContain('aria-selected="false"')
        ->toContain('aria-label="Previous slide"')
        ->toContain('aria-label="Next slide"');

    // Both slides are in the document; the unselected one is hidden rather
    // than absent.
    expect($html)
        ->toContain('id="carousel-panel-aid"')
        ->toContain('The priority deadline for Fall 2027 is March 1.')
        ->toContain('id="carousel-panel-advising"')
        ->toContain('Advising is open until 7 PM on Tuesdays this month.');

    expect(preg_match('/id="carousel-panel-advising"[^>]*hidden/', $html))->toBe(1);
    expect(preg_match('/id="carousel-panel-aid"[^>]*hidden/', $html))->toBe(0);

    // It never advances on its own, so unlike the countdown and the rotator
    // it has no aria-pressed pause control to go with an interval it does
    // not have.
    expect($html)->not->toContain('aria-pressed');
});

it('throws rather than render a carousel region with no name', function () {
    $this->render('<x-wsu::carousel :slides="$slides" />', ['slides' => [['id' => 'a', 'label' => 'A']]]);
})->throws(ViewException::class, 'must be given a `label`');

it('carries a status paragraph for the shared runtime to announce a slide change into, and it starts empty', function () {
    // Previous and Next keep focus on themselves, so nothing else on the
    // page tells a screen reader user the slide changed. Reported externally
    // against the deployed 2.0.7 showcase: pressing either button announces
    // nothing. The paragraph is what packages/css/src/theme.js writes the
    // new slide's name into; it is not the region itself, which would
    // announce on every autoplay tick if this carousel ever grew one.
    $html = $this->render(
        '<x-wsu::carousel :slides="$slides" label="Campus highlights">'
        .'<x-slot:aid>The priority deadline for Fall 2027 is March 1.</x-slot:aid>'
        .'<x-slot:advising>Advising is open until 7 PM on Tuesdays this month.</x-slot:advising>'
        .'</x-wsu::carousel>',
        [
            'slides' => [
                ['id' => 'aid', 'label' => 'Apply for financial aid'],
                ['id' => 'advising', 'label' => 'Extended advising hours'],
            ],
        ]
    );

    expect($html)->toContain('<p class="wsu-carousel__status wsu-sr-only" role="status" data-wsu-carousel-status></p>');
});

/*
|--------------------------------------------------------------------------
| Forms
|--------------------------------------------------------------------------
*/

it('wires a field to its label without being asked', function () {
    $html = $this->render('<x-wsu::form.input name="course" label="Course number" required />');

    expect($html)
        ->toContain('<label class="wsu-field__label" for="course">Course number')
        ->toContain('<span class="wsu-field__required">(required)</span>')
        ->toContain('<input class="wsu-input" type="text" id="course" name="course" value="" required>')
        ->not->toContain('aria-invalid');
});

it('sets aria-invalid and aria-describedby from the error bag', function () {
    $this->withViewErrors(['reason' => 'Tell us why you need this override.']);

    $html = $this->render('<x-wsu::form.textarea name="reason" label="Reason" required />');

    expect($html)
        ->toContain('aria-invalid="true"')
        ->toContain('aria-describedby="reason-error"')
        ->toContain('<p class="wsu-field__error" id="reason-error">')
        ->toContain('#wsu-circle-alert')
        ->toContain('Tell us why you need this override.');
});

it('describes a field by its hint and its error, in reading order', function () {
    $this->withViewErrors(['course' => 'That course does not exist.']);

    expect($this->render('<x-wsu::form.input name="course" label="Course" hint="For example, CSC 2110" />'))
        ->toContain('aria-describedby="course-hint course-error"')
        ->toContain('<p class="wsu-field__hint" id="course-hint">For example, CSC 2110</p>');
});

it('puts the hint before the control and the error after it, matching Vue exactly', function () {
    // THE DEFECT: Blade rendered the control, then included
    // partials/field-messages, which put both the hint and the error after
    // it. packages/vue/src/components/Input.vue puts the hint above the
    // control, "read before the user starts typing rather than discovered
    // afterwards", and the error below it. A Blade caller and a Vue caller
    // building the same form got the hint in a different place relative to
    // the control, for no reason a developer chose.
    $this->withViewErrors(['course' => 'That course does not exist.']);

    $html = $this->render(
        '<x-wsu::form.input name="course" label="Course" hint="For example, CSC 2110" />'
    );

    $hintPosition = strpos($html, 'wsu-field__hint');
    $controlPosition = strpos($html, '<input');
    $errorPosition = strpos($html, 'wsu-field__error');

    expect($hintPosition)->not->toBeFalse()
        ->and($controlPosition)->not->toBeFalse()
        ->and($errorPosition)->not->toBeFalse()
        ->and($hintPosition)->toBeLessThan($controlPosition)
        ->and($controlPosition)->toBeLessThan($errorPosition);
});

it('flattens array field names into usable ids', function () {
    $this->withViewErrors(['address.line1' => 'Required.']);

    expect($this->render('<x-wsu::form.input name="address[line1]" label="Line 1" />'))
        ->toContain('id="address-line1"')
        ->toContain('aria-describedby="address-line1-error"')
        ->toContain('name="address[line1]"');
});

it('redisplays what the user typed after a validation failure', function () {
    // WCAG 3.3.4. Losing input on error is hardest for exactly the people who
    // find typing hardest.
    session()->flashInput(['course' => 'MAT 2010']);
    request()->setLaravelSession(app('session.store'));

    expect($this->render('<x-wsu::form.input name="course" label="Course" />'))
        ->toContain('value="MAT 2010"');
});

it('renders a select with a disabled placeholder', function () {
    $html = $this->render('<x-wsu::form.select name="term" label="Term" placeholder="Choose a term" :options="$options" value="winter" />', [
        'options' => ['winter' => 'Winter 2027', 'fall' => 'Fall 2027'],
    ]);

    expect($html)
        ->toContain('<option value="" disabled>Choose a term</option>')
        ->toContain('<option value="winter" selected>Winter 2027</option>')
        ->toContain('<option value="fall">Fall 2027</option>');
});

it('reads a numeric option key as the identifier the server expects, not the label', function () {
    // PHP coerces `1 => 'Freshman'` to an integer key, and reading an int key
    // as "this is a plain list" submitted the label where the server
    // expected the identifier.
    $html = $this->render('<x-wsu::form.select name="num_select" :options="$options" value="2" />', [
        'options' => [1 => 'Freshman', 2 => 'Sophomore'],
    ]);

    expect($html)
        ->toContain('<option value="1">Freshman</option>')
        ->toContain('<option value="2" selected>Sophomore</option>')
        ->not->toContain('value="Freshman"')
        ->not->toContain('value="Sophomore"');
});

it('selects a list-shaped option by the value it actually submits, not by its array index', function () {
    $html = $this->render('<x-wsu::form.select name="term" :options="$options" value="Winter" />', [
        'options' => ['Fall', 'Winter', 'Spring'],
    ]);

    expect($html)
        ->toContain('<option value="Fall">Fall</option>')
        ->toContain('<option value="Winter" selected>Winter</option>')
        ->toContain('<option value="Spring">Spring</option>');
});

it('submits the identifier a select renders, not the label, all the way to the server', function () {
    // Options::map() used to return a value => label map. json_encode()d and
    // handed to RadioGroup.vue or Select.vue the way a controller sharing one
    // options array to both an Inertia prop and this Blade select naturally
    // would, Vue 3's v-for over a plain object yields its values, and every
    // option rendered with its label as the value: the identifier never
    // reached the server at all. This does not mount Vue; it proves the
    // other half, that the value a browser actually submits for this Blade
    // select is the real identifier, by extracting it from rendered markup
    // and posting it through a real request, the same way a browser would.
    Route::post('/register-term', fn (Request $request) => response()->json([
        'term' => $request->input('term'),
    ]));

    $html = $this->render('<x-wsu::form.select name="term" :options="$options" value="fall" />', [
        'options' => ['fall' => 'Fall 2027', 'winter' => 'Winter 2027'],
    ]);

    preg_match('/<option value="([^"]+)" selected>/', $html, $selected);

    expect($selected[1] ?? null)->toBe('fall');

    $this->postJson('/register-term', ['term' => $selected[1]])
        ->assertJsonPath('term', 'fall');
});

it('pairs a checkbox with a hidden false value so unchecking is submitted', function () {
    $html = $this->render('<x-wsu::form.checkbox name="advisor" label="I have spoken with my advisor" />');

    expect($html)
        ->toContain('<input type="hidden" name="advisor" value="0">')
        ->toContain('<label class="wsu-checkbox" for="advisor">')
        ->toContain('type="checkbox"');
});

it('separates the required marker from the label with a space, for a checkbox and a radio group', function () {
    $checkbox = $this->render('<x-wsu::form.checkbox name="advisor" label="I have spoken with my advisor" required />');

    expect($checkbox)
        ->toContain('I have spoken with my advisor <span class="wsu-field__required">')
        ->not->toContain('advisor<span');

    $radio = $this->render(
        '<x-wsu::form.radio name="delivery" label="Delivery" required :options="$options" />',
        ['options' => ['in-person' => 'In person']],
    );

    expect($radio)
        ->toContain('Delivery <span class="wsu-field__required">')
        ->not->toContain('Delivery<span');
});

it('groups radios in a fieldset with a legend', function () {
    $html = $this->render('<x-wsu::form.radio name="term" label="Term" :options="$options" value="fall" />', [
        'options' => ['winter' => 'Winter 2027', 'fall' => 'Fall 2027'],
    ]);

    expect($html)
        ->toContain('<fieldset class="wsu-field"')
        ->toContain('<legend class="wsu-field__label">Term')
        ->toContain('id="term-fall"')
        ->toContain('checked');
});

it('gives each radio option its own id even when two values slug the same', function () {
    // Two option values that slug to the same thing ("Yes!" and "Yes?",
    // "yes" and "Yes") derived the same id, and both labels pointed at
    // whichever input rendered first.
    $html = $this->render('<x-wsu::form.radio name="topic" label="Topic" :options="$options" />', [
        'options' => ['Yes!' => 'Yes!', 'Yes?' => 'Yes?'],
    ]);

    preg_match_all('/<input type="radio"[^>]*\bid="([^"]+)"/', $html, $inputIds);
    preg_match_all('/<label class="wsu-radio" for="([^"]+)"/', $html, $labelFors);

    expect($inputIds[1])->toHaveCount(2)
        ->and($inputIds[1][0])->not->toBe($inputIds[1][1])
        ->and($labelFors[1])->toBe($inputIds[1]);
});

it('reads a numeric radio option key as the identifier the server expects, not the label', function () {
    $html = $this->render('<x-wsu::form.radio name="level" :options="$options" value="2" />', [
        'options' => [1 => 'Freshman', 2 => 'Sophomore'],
    ]);

    expect($html)
        ->toContain('value="1"')
        ->toContain('value="2"')
        ->not->toContain('value="Freshman"')
        ->not->toContain('value="Sophomore"');

    preg_match_all('/<input type="radio"[^>]*>/', $html, $inputs);
    $checked = array_values(array_filter($inputs[0], fn ($input) => str_contains($input, 'checked')));

    expect($checked)->toHaveCount(1)
        ->and($checked[0])->toContain('value="2"');
});

it('summarises errors as links to the fields that failed', function () {
    $this->withViewErrors([
        'course' => 'That course does not exist.',
        'reason' => 'Tell us why you need this override.',
    ]);

    $html = $this->render('<x-wsu::form.error-summary />');

    expect($html)
        ->toContain('class="wsu-error-summary" id="error-summary" tabindex="-1"')
        ->toContain('There are problems with 2 answers.')
        ->toContain('<li><a href="#course">That course does not exist.</a></li>')
        ->toContain('<li><a href="#reason">Tell us why you need this override.</a></li>');
});

it('does not combine role="alert" with the focus initErrorSummary() gives it', function () {
    // Both together announce the summary twice, once as a live region and
    // once as the newly focused element; ErrorSummary.vue's own comment
    // reasons through the identical trade-off. Autofocus is the default, so
    // role is left off and the runtime's own focus call reaches the screen
    // reader instead.
    $this->withViewErrors(['delivery' => 'Choose how you want to attend.']);

    $html = $this->render('<x-wsu::form.error-summary />');

    expect($html)->not->toContain('role="alert"')
        ->and($html)->not->toContain('data-wsu-error-summary');
});

it('adds role="alert" and opts out of the runtime focus when autofocus is off', function () {
    // The one case that still needs the live region: nothing is going to
    // move focus there, so role="alert" is what makes the summary announced
    // at all. The opt-out attribute is applied automatically, since leaving
    // it to the caller to remember reintroduces the exact double
    // announcement this option exists to avoid.
    $this->withViewErrors(['delivery' => 'Choose how you want to attend.']);

    $html = $this->render('<x-wsu::form.error-summary :autofocus="false" />');

    expect($html)
        ->toContain('class="wsu-error-summary" data-wsu-error-summary="component" id="error-summary" role="alert" tabindex="-1"');
});

it('lands the summary link on the radio group it names', function () {
    // The two halves of this were tested separately for a long time and both
    // passed while the link went nowhere: the summary emitted #delivery and no
    // element in the document had that id, so following it moved the scroll
    // position and left focus on <body>. Assert them against each other.
    $this->withViewErrors(['delivery' => 'Choose how you want to attend.']);

    $html = $this->render(
        '<x-wsu::form.error-summary />'
        .'<x-wsu::form.radio name="delivery" label="Delivery" :options="$options" />',
        ['options' => ['in-person' => 'In person', 'online' => 'Online']],
    );

    preg_match('/<a href="#([^"]+)">Choose how you want to attend\.<\/a>/', $html, $link);
    $target = $link[1] ?? null;

    expect($target)->not->toBeNull()
        // Something in the page actually answers to the id the summary links at,
        ->and($html)->toMatch('/<[a-z]+[^>]*\sid="'.preg_quote($target, '/').'"[\s>]/')
        // and it is the group, focusable, so following the link moves focus.
        ->and($html)->toMatch('/<fieldset[^>]*\sid="'.preg_quote($target, '/').'"[^>]*\stabindex="-1"/');
});

it('renders no error summary when nothing failed', function () {
    expect($this->render('<x-wsu::form.error-summary />'))->toBe('');
});

it('reads a named error bag when told to', function () {
    view()->share('errors', (new ViewErrorBag)->put('override', new MessageBag(['reason' => 'Required.'])));

    expect($this->render('<x-wsu::form.input name="reason" label="Reason" bag="override" />'))
        ->toContain('aria-invalid="true"')
        ->toContain('Required.');

    // …and reads nothing from a bag that does not exist.
    expect($this->render('<x-wsu::form.input name="reason" label="Reason" />'))
        ->not->toContain('aria-invalid');
});
