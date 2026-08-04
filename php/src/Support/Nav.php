<?php

declare(strict_types=1);

namespace WSU\WayneUi\Support;

use Illuminate\Support\Facades\Request;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Str;

/**
 * Works out whether a navigation target is the page currently being viewed.
 *
 * WHY this exists at all
 * ---------------------------------------------------------------------------
 * WayneUI 1.x shipped a global function:
 *
 *     function navActive($route) {
 *         return starts_with(Route::currentRouteName(), $route) ? 'active' : '';
 *     }
 *
 * Two separate problems.
 *
 * First, `starts_with()` was one of the global string helpers Laravel
 * deprecated in 5.8 and **deleted in 9.0**. On any modern Laravel this is not a
 * deprecation notice, it is `Call to undefined function starts_with()`: a
 * fatal error thrown while rendering the navigation, i.e. on every page of the
 * application. That single line is why 1.x cannot run on a supported framework
 * version.
 *
 * Second, it was declared in the global namespace from a file autoloaded by the
 * package. Two packages doing that is a fatal redeclaration, and there is no
 * `function_exists` guard to make it survive. So the replacement is a class
 * with static methods and a Blade directive: namespaced, collision-proof, and
 * mockable.
 *
 * WHY `aria-current` and not a CSS class
 * ---------------------------------------------------------------------------
 * 1.x emitted `class="active"`, which says nothing to a screen reader; the
 * current page was conveyed by colour alone. WayneUI 2.0 styles the current
 * item off the `aria-current="page"` attribute itself (see chrome.css), so the
 * visual state and the accessible state are the same fact and cannot drift.
 */
final class Nav
{
    /**
     * Is this target the current page?
     *
     * Accepts, in order of how often it is useful:
     *
     *   - a route name, with `*` wildcards: `'courses.*'`
     *   - a list of route names, any of which counts as a match
     *   - a path or URL: `'/courses'`, `'courses/*'`, `'https://…/courses'`
     *   - a bool, so callers with their own logic can pass it straight through
     *   - null, which is never current
     *
     * @param  string|iterable<string>|bool|null  $target
     */
    public static function isActive(string|iterable|bool|null $target): bool
    {
        if (is_bool($target)) {
            return $target;
        }

        if ($target === null || $target === '') {
            return false;
        }

        if (is_iterable($target)) {
            foreach ($target as $candidate) {
                if (self::isActive($candidate)) {
                    return true;
                }
            }

            return false;
        }

        return self::matchesRoute($target) || self::matchesUrl($target);
    }

    /**
     * `'page'` when current, otherwise null: the value for an `aria-current`
     * attribute, so a Blade component can bind `:aria-current="…"` and have
     * Laravel drop the attribute entirely when it is null.
     *
     * @param  string|iterable<string>|bool|null  $target
     */
    public static function current(string|iterable|bool|null $target): ?string
    {
        return self::isActive($target) ? 'page' : null;
    }

    /**
     * The rendered attribute, with a leading space, or an empty string.
     *
     * This is what `@navActive('courses.index')` compiles to. It is a whole
     * attribute rather than a value so it can be dropped into a tag without a
     * surrounding `@if`, and it emits nothing when inactive: an
     * `aria-current="false"` is not the same as no `aria-current`, and some
     * assistive technology announces it.
     *
     * @param  string|iterable<string>|bool|null  $target
     */
    public static function attribute(string|iterable|bool|null $target): string
    {
        return self::isActive($target) ? ' aria-current="page"' : '';
    }

    /**
     * Match against the current route's name.
     *
     * `Route::currentRouteNamed()` understands the same `*` wildcards as the
     * rest of the framework, which is the behaviour 1.x was reaching for with
     * `starts_with()`, except that a prefix match also made `courses` match
     * `coursesAdmin`, and this does not.
     */
    private static function matchesRoute(string $target): bool
    {
        if (! self::routingAvailable()) {
            return false;
        }

        return Route::currentRouteNamed($target);
    }

    /**
     * Match against the current request URL or path.
     *
     * Only attempted for values that look like a location, so a route name
     * containing a dot is never accidentally compared to a path.
     */
    private static function matchesUrl(string $target): bool
    {
        if (! self::requestAvailable()) {
            return false;
        }

        $looksLikeLocation = Str::startsWith($target, ['/', 'http://', 'https://'])
            || Str::contains($target, '/');

        if (! $looksLikeLocation) {
            return false;
        }

        $request = Request::instance();

        if (Str::startsWith($target, ['http://', 'https://'])) {
            return $request->fullUrlIs($target) || $request->fullUrlIs(rtrim($target, '/').'/*');
        }

        return $request->is(ltrim($target, '/'));
    }

    /**
     * The chrome renders in contexts with no routing bound: a queued mail
     * preview, a console-rendered view, a package test that never boots the
     * router. Those must not fatal; they simply have no current page.
     */
    private static function routingAvailable(): bool
    {
        $container = app();

        return $container->bound('router') && Route::current() !== null;
    }

    private static function requestAvailable(): bool
    {
        return app()->bound('request');
    }
}
