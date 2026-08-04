<?php

declare(strict_types=1);

use App\Http\Middleware\SignInDemoUser;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Stands in for AccessID single sign-on, which this example has no way
        // to reach. It sets an authenticated user for the request and nothing
        // else, so <x-wsu::app-bar> reads the identity out of the auth guard
        // exactly as it would behind real SSO.
        $middleware->web(append: [
            SignInDemoUser::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })->create();
