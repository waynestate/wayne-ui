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

it('runs the install command non-interactively', function () {
    $config = config_path('wayne-ui.php');
    $assets = public_path('vendor/wayne-ui');

    try {
        $this->artisan('wayne-ui:install', ['--ui' => 'none', '--template' => 'internal'])
            ->assertSuccessful();

        expect(file_exists($config))->toBeTrue();
    } finally {
        // Testbench's application lives inside vendor/, so anything published
        // here has to be cleaned up or it leaks into every later run.
        @unlink($config);
        app(Filesystem::class)->deleteDirectory($assets);
    }
});

it('rejects an unknown --ui value rather than installing something wrong', function () {
    $this->artisan('wayne-ui:install', ['--ui' => 'bootstrap'])
        ->expectsOutputToContain('--ui must be one of: none, daisyui, shadcn; got "bootstrap".')
        ->assertFailed();

    expect(file_exists(config_path('wayne-ui.php')))->toBeFalse();
});
