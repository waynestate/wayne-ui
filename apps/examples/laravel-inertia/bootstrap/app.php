<?php

declare(strict_types=1);

use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\SignInDemoUser;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use WSU\WayneUi\Http\Middleware\HandleWayneUi;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->web(append: [
            // Stands in for AccessID single sign-on. It sets an authenticated
            // user for the request and nothing else, so HandleWayneUi reads the
            // identity out of the auth guard exactly as it would behind real SSO.
            SignInDemoUser::class,

            // Inertia's own shared props: `errors`, and the asset version that
            // makes a deploy force a full reload.
            HandleInertiaRequests::class,

            // WayneUI's shared props: appName, user, breadcrumbs, nav and
            // environment, all under one `wayneUi` key.
            //
            // Registered by the package as the alias `wayne-ui` and deliberately
            // NOT pushed onto the web group by the package itself. An application
            // adds it on purpose, because a package that silently appends props
            // to every Inertia response is genuinely hard to debug from the
            // application's side. The package also registers it as the route
            // middleware alias `wayne-ui`, if you would rather add it per route
            // than to the whole group.
            HandleWayneUi::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })->create();
