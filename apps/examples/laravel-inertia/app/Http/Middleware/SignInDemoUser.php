<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Auth\DemoUser;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Stands in for AccessID single sign-on.
 *
 * `Auth::setUser()` marks the guard as authenticated for this request only. It
 * writes nothing to the session and touches no database, which is why the whole
 * example runs on `php artisan serve` with no migration.
 *
 * The point is that nothing downstream knows the difference: HandleWayneUi calls
 * `Auth::user()` and reduces it to the one label the bar shows, the same call it
 * makes behind real SSO.
 */
final class SignInDemoUser
{
    public function handle(Request $request, Closure $next): Response
    {
        Auth::setUser(new DemoUser);

        return $next($request);
    }
}
