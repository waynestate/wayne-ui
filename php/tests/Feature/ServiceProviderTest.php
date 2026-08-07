<?php

declare(strict_types=1);

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Filesystem\Filesystem;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\View;
use Illuminate\Support\ServiceProvider;
use WSU\WayneUi\Breadcrumbs;
use WSU\WayneUi\Http\Middleware\HandleWayneUi;

/*
|--------------------------------------------------------------------------
| Provider registration
|--------------------------------------------------------------------------
*/

it('merges the package config, so config() works before anything is published', function () {
    // THE 1.x DEFECT: there was no register() body and no mergeConfigFrom, so
    // every config('wayne-ui.*') lookup returned null on a fresh install and the
    // package's own views rendered blanks until the developer ran vendor:publish.
    expect(config('wayne-ui.template'))->toBe('internal')
        ->and(config('wayne-ui.title_separator'))->toBe(' | ')
        ->and(config('wayne-ui.assets.icons'))->toBe('/vendor/wayne-ui/icons.svg')
        ->and(config('wayne-ui.page_header'))->toBeTrue();
});

it('lets the application override a single config key without publishing the rest', function () {
    config()->set('wayne-ui.template', 'public');

    expect(config('wayne-ui.template'))->toBe('public')
        // Untouched keys still come from the package defaults.
        ->and(config('wayne-ui.assets.icons'))->toBe('/vendor/wayne-ui/icons.svg');
});

it('registers the breadcrumb service as a scoped binding', function () {
    expect(app()->bound(Breadcrumbs::class))->toBeTrue()
        ->and(app()->isShared(Breadcrumbs::class))->toBeTrue()
        ->and(app('wayne-ui.breadcrumbs'))->toBe(app(Breadcrumbs::class));
});

it('registers the wayne-ui view namespace', function () {
    expect(View::exists('wayne-ui::components.breadcrumbs'))->toBeTrue()
        ->and(View::exists('wayne-ui::components.app-shell'))->toBeTrue();
});

it('registers the wsu anonymous component namespace', function () {
    expect(Blade::render('<x-wsu::badge variant="success">Open</x-wsu::badge>'))
        ->toContain('wsu-badge--success');
});

it('resolves nested components under the wsu namespace', function () {
    expect(Blade::render('<x-wsu::form.input name="course" label="Course number" />'))
        ->toContain('class="wsu-input"')
        ->toContain('for="course"');
});

/*
|--------------------------------------------------------------------------
| Publish groups
|--------------------------------------------------------------------------
*/

it('namespaces every publish tag', function () {
    $groups = array_keys(ServiceProvider::$publishGroups);

    // 1.x published under `config`, `public`, `layouts` and `partials`, generic
    // enough that `vendor:publish --tag=config` publishes every package at once.
    expect($groups)
        ->toContain('wayne-ui-config')
        ->toContain('wayne-ui-views')
        ->and(array_filter($groups, fn (string $g) => in_array($g, ['config', 'public', 'layouts', 'partials'], true)))
        ->toBe([]);
});

it('publishes the config to config/wayne-ui.php', function () {
    $paths = ServiceProvider::pathsToPublish(null, 'wayne-ui-config');

    expect(array_values($paths))->toBe([config_path('wayne-ui.php')]);
});

it('publishes the assets tag from inside php/, not from packages/, and finds real files there', function () {
    // THE DEFECT: this used to resolve realpath(__DIR__.'/../../packages/css/dist'),
    // a gitignored build directory that was never inside a Composer archive
    // for any real install, so this publish tag was never registered outside
    // this monorepo and wayne-ui:install claimed success while publishing
    // nothing. packages/ is also now export-ignore'd from the archive Packagist
    // builds a tag from (.gitattributes), so a fix that merely found a
    // different path under packages/ would still fail the day a new tag ships.
    $paths = ServiceProvider::pathsToPublish(null, 'wayne-ui-assets');
    $source = array_key_first($paths);

    expect($source)->not->toBeNull()
        ->and($source)->toContain(DIRECTORY_SEPARATOR.'php'.DIRECTORY_SEPARATOR.'resources'.DIRECTORY_SEPARATOR.'dist')
        ->and($source)->not->toContain(DIRECTORY_SEPARATOR.'packages'.DIRECTORY_SEPARATOR)
        ->and(is_file($source.DIRECTORY_SEPARATOR.'wayne-ui.css'))->toBeTrue()
        ->and(is_file($source.DIRECTORY_SEPARATOR.'wayne-ui-theme.js'))->toBeTrue()
        ->and(is_file($source.DIRECTORY_SEPARATOR.'icons.svg'))->toBeTrue();
});

/*
|--------------------------------------------------------------------------
| Blade directives
|--------------------------------------------------------------------------
*/

it('registers @navActive in place of the removed global helper', function () {
    // 1.x's navActive() called starts_with(), deleted in Laravel 9. A fatal
    // error raised while rendering the navigation of every page. And it was a
    // global function, so two packages defining one was a redeclaration fatal.
    expect(function_exists('navActive'))->toBeFalse()
        ->and(Blade::getCustomDirectives())->toHaveKey('navActive');
});

it('emits aria-current from @navActive only for the current route', function () {
    Route::get('/courses', fn () => Blade::render('<a href="/courses" @navActive("courses.index")>Courses</a>'))
        ->name('courses.index');

    Route::get('/advising', fn () => Blade::render('<a href="/courses" @navActive("courses.index")>Courses</a>'))
        ->name('advising.index');

    $this->get('/courses')->assertSee('aria-current="page"', false);
    $this->get('/advising')->assertDontSee('aria-current', false);
});

it('registers @breadcrumbs and renders the request trail', function () {
    app(Breadcrumbs::class)->push('Home', '/')->push('Advising');

    expect(Blade::render('@breadcrumbs'))
        ->toContain('wsu-breadcrumbs__list')
        ->toContain('Advising');
});

/*
|--------------------------------------------------------------------------
| Middleware
|--------------------------------------------------------------------------
*/

it('aliases the middleware without forcing it onto the web group', function () {
    $router = app('router');

    expect($router->getMiddleware())->toHaveKey('wayne-ui')
        ->and($router->getMiddleware()['wayne-ui'])->toBe(HandleWayneUi::class)
        ->and($router->getMiddlewareGroups()['web'] ?? [])->not->toContain(HandleWayneUi::class);
});

/*
|--------------------------------------------------------------------------
| Console
|--------------------------------------------------------------------------
*/

it('registers the install command', function () {
    expect(array_keys(app(Kernel::class)->all()))
        ->toContain('wayne-ui:install');
});

it('runs the install command non-interactively and actually publishes the assets it claims to', function () {
    $config = config_path('wayne-ui.php');
    $assets = public_path('vendor/wayne-ui');

    try {
        $this->artisan('wayne-ui:install', ['--ui' => 'none', '--template' => 'internal'])
            ->expectsOutputToContain('Published public/vendor/wayne-ui')
            ->doesntExpectOutputToContain('was not published')
            ->assertSuccessful();

        expect(file_exists($config))->toBeTrue()
            // THE DEFECT: the command used to print this line unconditionally,
            // whether or not vendor:publish actually copied anything. Assert
            // against the filesystem, not just the exit code, or this test
            // passes for the same reason the bug shipped: everything published
            // successfully inside this monorepo even when it could not for a
            // real Composer consumer.
            ->and(file_exists($assets.'/wayne-ui.css'))->toBeTrue()
            ->and(file_exists($assets.'/icons.svg'))->toBeTrue();
    } finally {
        // Testbench's application lives inside vendor/, so anything published
        // here has to be cleaned up or it leaks into every later run.
        @unlink($config);
        app(Filesystem::class)->deleteDirectory($assets);
    }
});

it('publishes the assets honestly on the Inertia stack too', function () {
    // The false "DONE" was never specific to Blade: --stack=inertia calls the
    // same publishAssets(), and qa/claims/install-vue-inertia.md reproduced
    // the identical failure against a real laravel/vue-starter-kit scaffold.
    // Covering it here rather than assuming the Blade coverage above implies
    // it, since it is the same defect in a method that takes $stack and had
    // never actually been exercised with 'inertia'.
    $assets = public_path('vendor/wayne-ui');

    try {
        $this->artisan('wayne-ui:install', ['--stack' => 'inertia', '--ui' => 'none', '--template' => 'internal'])
            ->expectsOutputToContain('Published public/vendor/wayne-ui')
            ->doesntExpectOutputToContain('was not published')
            ->assertSuccessful();

        expect(file_exists($assets.'/wayne-ui.css'))->toBeTrue();
    } finally {
        @unlink(config_path('wayne-ui.php'));
        app(Filesystem::class)->deleteDirectory($assets);
    }
});

it('imports the official adapter when the public template is installed under vite', function () {
    // THE DEFECT: --template=public was resolved, printed back to the developer
    // as "Template public", and then never passed to wireStyles(), which built
    // its import list from the component library alone. So a public application
    // installed exactly as the guide says to install it rendered the official
    // wayne.edu masthead and footer as raw unstyled markup.
    //
    // It was invisible from every direction. No console error, no failed
    // request, no missing file: the official chrome's own markup arrives from
    // @waynestate/wsuheader and renders, it simply has none of the styles that
    // sit it next to WayneUI layout. The non-Vite path was always correct,
    // because Asset::stylesheet() picks wayne-ui-official.css for a public
    // template, so this only ever bit the path the guide actually recommends.
    $vite = base_path('vite.config.js');
    $css = base_path('resources/css/app.css');
    $files = app(Filesystem::class);

    try {
        $files->put($vite, "export default {}\n");
        $files->ensureDirectoryExists(dirname($css));
        $files->put($css, "@import \"tailwindcss\";\n\n.example { color: red; }\n");

        $this->artisan('wayne-ui:install', ['--ui' => 'none', '--template' => 'public'])
            ->assertSuccessful();

        $written = (string) $files->get($css);

        expect($written)->toContain('@import "@waynestate/wayne-ui-css";')
            ->and($written)->toContain('@import "@waynestate/wayne-ui-css/official";')
            // Still inserted into the leading @import run rather than appended
            // after a rule, which would be invalid CSS that Vite drops without
            // failing the build.
            ->and(strpos($written, '@import "@waynestate/wayne-ui-css/official";'))
            ->toBeLessThan(strpos($written, '.example'));
    } finally {
        @unlink($vite);
        @unlink($css);
        @unlink(config_path('wayne-ui.php'));
        $files->deleteDirectory(public_path('vendor/wayne-ui'));
    }
});

it('imports the official adapter on an internal install too, because the template is a runtime decision', function () {
    // THE DEFECT (live acceptance testing of 2.0.6, real Packagist install,
    // driven in Chromium): this import used to be conditional on
    // --template=public at install time. But the template is not an
    // install-time-only decision. config/wayne-ui.php reads it from
    // env('WAYNE_UI_TEMPLATE', ...), <x-wsu::app-shell template="public">
    // documents a per-page override, and the Inertia path documents a
    // per-request override via the wayneUi.app.template prop. An application
    // installed with the default internal template that later opts a page
    // into the public template shipped a completely unstyled official
    // masthead: raw black text, an oversized shield SVG, no failed request,
    // no console error, because nothing was missing as far as the browser
    // was concerned. This was reproduced independently on both a clean Blade
    // scaffold (per-page override) and an Inertia scaffold (per-request
    // override), and adding this one import fixed it pixel for pixel.
    //
    // So the import is now unconditional: every install that wires the
    // stylesheet gets it, public and internal alike. The cost is 10.2 kB of
    // CSS that is inert unless official-chrome markup is on the page; the
    // benefit is that the stylesheet is ready for a decision it does not get
    // the last word on.
    $vite = base_path('vite.config.js');
    $css = base_path('resources/css/app.css');
    $files = app(Filesystem::class);

    try {
        $files->put($vite, "export default {}\n");
        $files->ensureDirectoryExists(dirname($css));
        $files->put($css, "@import \"tailwindcss\";\n");

        $this->artisan('wayne-ui:install', ['--ui' => 'none', '--template' => 'internal'])
            ->assertSuccessful();

        expect((string) $files->get($css))
            ->toContain('@import "@waynestate/wayne-ui-css";')
            ->toContain('@import "@waynestate/wayne-ui-css/official";');
    } finally {
        @unlink($vite);
        @unlink($css);
        @unlink(config_path('wayne-ui.php'));
        $files->deleteDirectory(public_path('vendor/wayne-ui'));
    }
});

it('no longer registers the retired wayne-ui-vue publish tag', function () {
    // D-015: the tag ejected packages/vue/src, which .gitattributes now
    // export-ignores from the Composer archive, so it would publish nothing,
    // silently, from the next tag. Retired rather than patched: every guide
    // already installs @waynestate/wayne-ui-vue from npm, and D-010 recorded
    // that a republish half updated the copy it did produce.
    $groups = array_keys(ServiceProvider::$publishGroups);

    expect($groups)->not->toContain('wayne-ui-vue')
        ->and(ServiceProvider::pathsToPublish(null, 'wayne-ui-vue'))->toBe([]);
});

it('rejects an unknown --ui value rather than installing something wrong', function () {
    $this->artisan('wayne-ui:install', ['--ui' => 'bootstrap'])
        ->expectsOutputToContain('--ui must be one of: none, daisyui, shadcn; got "bootstrap".')
        ->assertFailed();

    expect(file_exists(config_path('wayne-ui.php')))->toBeFalse();
});

/*
|--------------------------------------------------------------------------
| wayne-ui:install, stylesheet wiring
|--------------------------------------------------------------------------
*/

it('inserts the WayneUI import before existing rules rather than appending after them', function () {
    // THE DEFECT: this used to be appended to the end of the file. CSS
    // requires @import to precede every other statement except @charset and
    // an empty @layer, and a real application's resources/css/app.css is
    // never empty by the time this command runs. An import appended after
    // existing rules is not a stray declaration, it is invalid CSS that a
    // bundler drops silently rather than fails the build on, so the entire
    // WayneUI stylesheet vanished from the output with nothing anywhere
    // saying so. See qa/claims/install-vue-inertia.md.
    $vite = base_path('vite.config.js');
    $css = base_path('resources/css/app.css');

    app(Filesystem::class)->ensureDirectoryExists(dirname($css));
    file_put_contents($vite, '');
    file_put_contents($css, <<<'CSS'
        @import "tailwindcss";

        @theme {
            --font-sans: Instrument Sans, sans-serif;
        }

        .custom-rule {
            color: red;
        }
        CSS);

    try {
        $this->artisan('wayne-ui:install', ['--ui' => 'none', '--template' => 'internal'])
            ->assertSuccessful();

        $result = file_get_contents($css);
        $importPosition = strpos($result, '@import "@waynestate/wayne-ui-css";');
        $themePosition = strpos($result, '@theme {');
        $rulePosition = strpos($result, '.custom-rule');

        expect($importPosition)->not->toBeFalse()
            ->and($themePosition)->not->toBeFalse()
            ->and($importPosition)->toBeLessThan($themePosition)
            ->and($importPosition)->toBeLessThan($rulePosition)
            // Tailwind's own import stays first: every daisyUI/shadcn usage
            // example this package ships shows tailwindcss before wayne-ui-css.
            ->and(strpos($result, '@import "tailwindcss";'))->toBeLessThan($importPosition);
    } finally {
        @unlink($vite);
        @unlink($css);
        @unlink(config_path('wayne-ui.php'));
        app(Filesystem::class)->deleteDirectory(public_path('vendor/wayne-ui'));
    }
});

it('does not duplicate the import on a second run', function () {
    $vite = base_path('vite.config.js');
    $css = base_path('resources/css/app.css');

    app(Filesystem::class)->ensureDirectoryExists(dirname($css));
    file_put_contents($vite, '');
    file_put_contents($css, '@import "tailwindcss";'."\n");

    try {
        $this->artisan('wayne-ui:install', ['--ui' => 'none', '--template' => 'internal'])->assertSuccessful();
        $this->artisan('wayne-ui:install', ['--ui' => 'none', '--template' => 'internal'])
            ->expectsOutputToContain('resources/css/app.css already imports WayneUI')
            ->assertSuccessful();

        $written = (string) file_get_contents($css);

        expect(substr_count($written, '@import "@waynestate/wayne-ui-css";'))->toBe(1)
            // The official import is unconditional now, so it goes through the
            // same idempotency check as every other import: present once after
            // two runs, not once per run.
            ->and(substr_count($written, '@import "@waynestate/wayne-ui-css/official";'))->toBe(1);
    } finally {
        @unlink($vite);
        @unlink($css);
        @unlink(config_path('wayne-ui.php'));
        app(Filesystem::class)->deleteDirectory(public_path('vendor/wayne-ui'));
    }
});

/*
|--------------------------------------------------------------------------
| wayne-ui:install, persisting the template choice
|--------------------------------------------------------------------------
*/

it('persists --template=public into the published config default', function () {
    // THE DEFECT: --template=public was resolved, printed back as "Template
    // ... public", and used to pick the stylesheet import, but never written
    // to config/wayne-ui.php. The published file always kept
    // env('WAYNE_UI_TEMPLATE', 'internal'), so config('wayne-ui.template')
    // stayed 'internal' and the guide's own first page rendered the compact
    // internal bar instead of the official masthead. Loading the published
    // file fresh, the way a real request would on its next boot, is the only
    // way to see this: reading the in-memory config would still show
    // whatever booted before the command ran.
    $config = config_path('wayne-ui.php');

    try {
        $this->artisan('wayne-ui:install', ['--ui' => 'none', '--template' => 'public'])
            ->assertSuccessful();

        $fresh = require $config;

        expect($fresh['template'])->toBe('public');
    } finally {
        @unlink($config);
        app(Filesystem::class)->deleteDirectory(public_path('vendor/wayne-ui'));
    }
});

it('leaves the published default at internal when --template=internal is chosen', function () {
    $config = config_path('wayne-ui.php');

    try {
        $this->artisan('wayne-ui:install', ['--ui' => 'none', '--template' => 'internal'])
            ->assertSuccessful();

        $fresh = require $config;

        expect($fresh['template'])->toBe('internal');
    } finally {
        @unlink($config);
        app(Filesystem::class)->deleteDirectory(public_path('vendor/wayne-ui'));
    }
});

it('stays idempotent when the install command runs twice with the same template', function () {
    $config = config_path('wayne-ui.php');

    try {
        $this->artisan('wayne-ui:install', ['--ui' => 'none', '--template' => 'public'])
            ->assertSuccessful();
        $this->artisan('wayne-ui:install', ['--ui' => 'none', '--template' => 'public'])
            ->assertSuccessful();

        $fresh = require $config;

        expect($fresh['template'])->toBe('public')
            // A second rewrite of the same value must not duplicate the line
            // or otherwise corrupt the file.
            ->and(substr_count((string) file_get_contents($config), "'template' =>"))->toBe(1);
    } finally {
        @unlink($config);
        app(Filesystem::class)->deleteDirectory(public_path('vendor/wayne-ui'));
    }
});

it('lets WAYNE_UI_TEMPLATE still override the persisted default', function () {
    // persistTemplate() rewrites the default inside env(), it does not remove
    // the env() call, so an operator's environment variable still wins over
    // whatever the installer chose. That is the entire reason the default is
    // rewritten in place rather than the line being replaced with a bare
    // string.
    $config = config_path('wayne-ui.php');

    putenv('WAYNE_UI_TEMPLATE=internal');
    $_ENV['WAYNE_UI_TEMPLATE'] = 'internal';
    $_SERVER['WAYNE_UI_TEMPLATE'] = 'internal';

    try {
        $this->artisan('wayne-ui:install', ['--ui' => 'none', '--template' => 'public'])
            ->assertSuccessful();

        $fresh = require $config;

        expect($fresh['template'])->toBe('internal');
    } finally {
        putenv('WAYNE_UI_TEMPLATE');
        unset($_ENV['WAYNE_UI_TEMPLATE'], $_SERVER['WAYNE_UI_TEMPLATE']);
        @unlink($config);
        app(Filesystem::class)->deleteDirectory(public_path('vendor/wayne-ui'));
    }
});

it('inserts as the very first line when the stylesheet has no leading @import or @charset', function () {
    $vite = base_path('vite.config.js');
    $css = base_path('resources/css/app.css');

    app(Filesystem::class)->ensureDirectoryExists(dirname($css));
    file_put_contents($vite, '');
    file_put_contents($css, ".custom-rule {\n  color: red;\n}\n");

    try {
        $this->artisan('wayne-ui:install', ['--ui' => 'none', '--template' => 'internal'])->assertSuccessful();

        expect(file_get_contents($css))->toStartWith('/* WayneUI */'.PHP_EOL.'@import "@waynestate/wayne-ui-css";');
    } finally {
        @unlink($vite);
        @unlink($css);
        @unlink(config_path('wayne-ui.php'));
        app(Filesystem::class)->deleteDirectory(public_path('vendor/wayne-ui'));
    }
});
