<?php

declare(strict_types=1);

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Route;
use WSU\WayneUi\Breadcrumbs;
use WSU\WayneUi\Http\Middleware\HandleWayneUi;

/*
|--------------------------------------------------------------------------
| Inertia shared props
|--------------------------------------------------------------------------
|
| inertiajs/inertia-laravel is a `suggest`, not a `require`, so the suite runs
| without it. What can be tested here is everything either side of the Inertia
| call: that a Blade-only application is unaffected, and that the payloads the
| middleware would share are the right shape. Which is the part that has to
| agree with the Vue components.
|
*/

/** A subclass that exposes the payload builders. */
function wayneUiMiddleware(): HandleWayneUi
{
    return new class extends HandleWayneUi
    {
        /** @return array<string, mixed> */
        public function appProps(): array
        {
            return $this->app();
        }

        /** @return array<string, mixed>|null */
        public function userProps(): ?array
        {
            return $this->user();
        }

        /** @return array<string, mixed> */
        public function navProps(): array
        {
            return $this->nav();
        }

        /** @return array<string, mixed> */
        public function environmentProps(): array
        {
            return $this->environment();
        }
    };
}

it('passes the request through untouched when Inertia is not installed', function () {
    $called = false;

    $response = (new HandleWayneUi)->handle(
        Request::create('/courses'),
        function (Request $request) use (&$called) {
            $called = true;

            return response('ok');
        }
    );

    expect($called)->toBeTrue()
        ->and($response->getContent())->toBe('ok');
});

it('shares the application identity and the resolved title', function () {
    app(Breadcrumbs::class)->push('Home', '/')->pushAsHeading('Select courses');

    expect(wayneUiMiddleware()->appProps())->toBe([
        'name' => 'Course Registration',
        'title' => 'Course Registration | Select courses',
        'heading' => 'Select courses',
        'subheading' => null,
        'home' => '/',
        'template' => 'internal',
    ]);
});

it('shares nothing for the user when nobody is signed in', function () {
    expect(wayneUiMiddleware()->userProps())->toBeNull();
});

it('resolves the current nav item on the server', function () {
    // Only the server knows the route name. A Vue component comparing
    // window.location.pathname gets it wrong for every route with a parameter,
    // and gets it differently wrong from the Blade components.
    Config::set('wayne-ui.nav', [
        ['label' => 'Catalog', 'url' => '/catalog', 'route' => 'catalog.*'],
        ['label' => 'Advising', 'url' => '/advising', 'route' => 'advising.index'],
    ]);

    Route::get('/catalog/{subject}', fn () => response()->json(
        wayneUiMiddleware()->navProps()
    ))->name('catalog.show');

    $this->getJson('/catalog/csc')
        ->assertJsonPath('primary.0.current', true)
        ->assertJsonPath('primary.1.current', false);
});

it('marks a sidebar group as current when one of its children is', function () {
    Config::set('wayne-ui.sidebar.items', [[
        'label' => 'Records',
        'url' => '/records',
        'items' => [
            ['label' => 'Transcripts', 'url' => '/records/transcripts', 'route' => 'records.transcripts'],
        ],
    ]]);

    Route::get('/records/transcripts', fn () => response()->json(
        wayneUiMiddleware()->navProps()
    ))->name('records.transcripts');

    // Otherwise the open section gives no indication of where you are.
    $this->getJson('/records/transcripts')
        ->assertJsonPath('sidebar.0.current', true)
        ->assertJsonPath('sidebar.0.items.0.current', true);
});

it('shares the environment as a fact and a sentence', function () {
    Config::set('wayne-ui.environment.ribbon', true);

    expect(wayneUiMiddleware()->environmentProps())->toBe([
        'name' => 'testing',
        'production' => false,
        'ribbon' => true,
        'label' => 'Testing. Data here is not real',
    ]);
});

it('nests every prop under one key so an application prop cannot be clobbered', function () {
    expect(config('wayne-ui.inertia.namespace'))->toBe('wayneUi');
});
