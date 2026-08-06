<?php

declare(strict_types=1);

namespace WSU\WayneUi\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;
use WSU\WayneUi\Breadcrumbs;
use WSU\WayneUi\Support\Environment;
use WSU\WayneUi\Support\Nav;

/**
 * Shares the chrome's data with Inertia.
 *
 * WHY this exists
 * ---------------------------------------------------------------------------
 * The Blade components read the application name, the signed-in user, the
 * breadcrumb trail, the navigation and the environment straight out of the
 * container. A Vue component in an Inertia application cannot: it only sees
 * what the server put in the page's props. Without this middleware every
 * Inertia application would reimplement the same five shared props, and each
 * would get the shape subtly wrong, so the Vue and Blade chrome would drift.
 *
 * WHY the props are closures
 * ---------------------------------------------------------------------------
 * Middleware runs before the controller, and the controller is where
 * breadcrumbs get pushed. A value read here would always be the empty trail.
 * Inertia resolves closure props when the response is rendered, which is after
 * the controller has run, so the closure sees the finished trail. This is the
 * same reason the trail must be re-readable: see Breadcrumbs, and the 1.x
 * defect where rendering consumed it.
 *
 * WHY it is an alias rather than global middleware
 * ---------------------------------------------------------------------------
 * The service provider registers this as `'wayne-ui'` and does not push it onto
 * the `web` group. An application adds it deliberately. A package that silently
 * appends props to every Inertia response is genuinely difficult to debug from
 * the application's side, and Blade-only applications should not pay for it at
 * all.
 */
class HandleWayneUi
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($this->shouldShare()) {
            $this->share($request);
        }

        return $next($request);
    }

    /**
     * Inertia is a `suggest`. Blade-only applications must not fatal because a
     * class they never installed is missing.
     */
    protected function shouldShare(): bool
    {
        return (bool) config('wayne-ui.inertia.enabled', true)
            && class_exists(Inertia::class);
    }

    /**
     * Push the shared props onto Inertia.
     *
     * Everything is nested under one configurable key rather than scattered at
     * the top level, so an application's own `auth` or `flash` prop can never
     * be clobbered by ours.
     */
    protected function share(Request $request): void
    {
        $namespace = (string) config('wayne-ui.inertia.namespace', 'wayneUi');
        $enabled = (array) config('wayne-ui.inertia.share', []);

        $props = [];

        if (Arr::get($enabled, 'app', true)) {
            $props['app'] = fn (): array => $this->app();
        }

        if (Arr::get($enabled, 'user', true)) {
            $props['user'] = fn (): ?array => $this->user();
        }

        if (Arr::get($enabled, 'breadcrumbs', true)) {
            // Deliberately a closure: the trail does not exist yet.
            $props['breadcrumbs'] = fn (): array => app(Breadcrumbs::class)->toArray();
        }

        if (Arr::get($enabled, 'nav', true)) {
            $props['nav'] = fn (): array => $this->nav();
        }

        if (Arr::get($enabled, 'environment', true)) {
            $props['environment'] = fn (): array => $this->environment();
        }

        if ($props === []) {
            return;
        }

        Inertia::share($namespace, $props);
    }

    /**
     * Identity and title, resolved at render time so a controller that called
     * `Breadcrumbs::setTitle()` is reflected.
     *
     * @return array{name: string, title: string, heading: string|null, subheading: string|null, home: string, template: string}
     */
    protected function app(): array
    {
        $breadcrumbs = app(Breadcrumbs::class);

        return [
            'name' => $breadcrumbs->appName(),
            'title' => $breadcrumbs->getTitle(),
            'heading' => $breadcrumbs->getHeading(),
            'subheading' => $breadcrumbs->getSubheading(),
            'home' => (string) config('wayne-ui.home', '/'),
            'template' => (string) config('wayne-ui.template', 'internal'),
        ];
    }

    /**
     * The signed-in user, reduced to what the chrome displays.
     *
     * WHY not the whole model: a shared prop is serialised into the HTML of
     * every page. Handing the Vue app the entire user record means every
     * column on it, including anything the application later adds, such as a
     * remember token or an internal flag, is published in the page source.
     * The bar shows one label, so one label is what is shared.
     *
     * @return array{label: string, name: string|null, email: string|null}|null
     */
    protected function user(): ?array
    {
        if (! config('wayne-ui.user.enabled', true)) {
            return null;
        }

        if (! app()->bound('auth')) {
            return null;
        }

        $user = Auth::user();

        if ($user === null) {
            return null;
        }

        $label = null;

        foreach ((array) config('wayne-ui.user.attributes', ['name']) as $attribute) {
            $value = data_get($user, $attribute);

            if (is_string($value) && $value !== '') {
                $label = $value;
                break;
            }
        }

        if ($label === null) {
            return null;
        }

        return [
            'label' => $label,
            'name' => is_string($name = data_get($user, 'name')) ? $name : null,
            'email' => is_string($email = data_get($user, 'email')) ? $email : null,
        ];
    }

    /**
     * Primary and sidebar navigation, with the current item already resolved.
     *
     * WHY the server decides what is current: only the server knows the route
     * name. A Vue component comparing `window.location.pathname` gets it wrong
     * for every route with a parameter, and gets it differently wrong from the
     * Blade components, which is exactly the drift this middleware exists to
     * prevent.
     *
     * WHY sidebarEnabled, alongside a list rather than folded into it:
     * app-shell.blade.php and app-bar.blade.php both read
     * `wayne-ui.sidebar.enabled` to decide whether the sidebar and its drawer
     * toggle exist at all, a separate question from whether any items happen to
     * be configured. Without this, an Inertia layout has no way to make the
     * same decision and renders the sidebar chrome unconditionally, an empty
     * drawer included.
     *
     * @return array{primary: list<array<string, mixed>>, sidebar: list<array<string, mixed>>, sidebarEnabled: bool}
     */
    protected function nav(): array
    {
        return [
            'primary' => $this->resolveItems((array) config('wayne-ui.nav', [])),
            'sidebar' => $this->resolveItems((array) config('wayne-ui.sidebar.items', [])),
            'sidebarEnabled' => (bool) config('wayne-ui.sidebar.enabled', true),
        ];
    }

    /**
     * @param  array<int, array<string, mixed>>  $items
     * @return list<array<string, mixed>>
     */
    protected function resolveItems(array $items): array
    {
        return array_values(array_map(function (array $item): array {
            /** @var string|iterable<string>|bool|null $target */
            $target = $item['route'] ?? $item['url'] ?? null;

            $item['current'] = Nav::isActive($target);

            // The Vue chrome (AppBar, SidebarNav, Breadcrumbs) renders `item.href`,
            // the HTML attribute name; config and the Blade guide document 'url'
            // and 'route', Laravel's own idiom. Resolved once, here, rather than
            // asking every consumer to translate one config shape into another.
            $item['href'] = $this->resolveHref($item);

            if (isset($item['items']) && is_array($item['items'])) {
                $item['items'] = $this->resolveItems($item['items']);

                // A collapsed group whose child is current reads as current too,
                // otherwise the open section gives no indication of where you are.
                $item['current'] = $item['current']
                    || in_array(true, array_column($item['items'], 'current'), true);
            }

            return $item;
        }, $items));
    }

    /**
     * The one real URL a nav item points at, whichever config key named it.
     *
     * 'url' wins when both are set, because 'route' also accepts a wildcard
     * pattern ('register.*') for deciding whether the item is current, and a
     * wildcard is not a route Laravel's own route() helper can resolve. A
     * heading-only sidebar group carries neither and gets null back: it is a
     * label, not a link, and SidebarNav never reads a group's own 'href'.
     */
    protected function resolveHref(array $item): ?string
    {
        $url = $item['url'] ?? null;

        if (is_string($url) && $url !== '') {
            return $url;
        }

        $route = $item['route'] ?? null;

        if (! is_string($route) || $route === '' || str_contains($route, '*')) {
            return null;
        }

        if (! app()->bound('router') || ! Route::has($route)) {
            return null;
        }

        return route($route);
    }

    /**
     * @return array{name: string|null, production: bool, ribbon: bool, label: string}
     */
    protected function environment(): array
    {
        return [
            'name' => Environment::name(),
            'production' => Environment::isProduction(),
            'ribbon' => Environment::shouldShowRibbon(),
            'label' => Environment::label(),
        ];
    }
}
