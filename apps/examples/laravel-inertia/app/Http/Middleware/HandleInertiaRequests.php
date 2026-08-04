<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

/**
 * Inertia's own middleware, published by `php artisan inertia:middleware`.
 *
 * It contributes two things this application relies on:
 *
 *   errors   the flashed validation bag, shared on every response, which is how
 *            a failed POST reaches the Vue form components at all;
 *   version  the asset fingerprint, so a deploy forces a full reload instead of
 *            leaving people on a stale bundle talking to a new server.
 *
 * Everything to do with the Wayne State chrome is in WSU\WayneUi\Http\Middleware\HandleWayneUi
 * rather than here. Keeping them apart means an upgrade of the design system
 * does not ask the application to hand-merge a share() method.
 */
final class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),

            // One-off messages, which are the application's business rather than
            // the design system's.
            'flash' => [
                'status' => fn (): ?string => $request->session()->get('status'),
            ],
        ];
    }
}
