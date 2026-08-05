<?php

declare(strict_types=1);

namespace WSU\WayneUi;

use Illuminate\Contracts\Http\Kernel;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\ServiceProvider;
use WSU\WayneUi\Console\InstallCommand;
use WSU\WayneUi\Http\Middleware\HandleWayneUi;
use WSU\WayneUi\Support\Nav;
use WSU\WayneUi\Support\UniqueId;

/**
 * Wires WayneUI into a Laravel application.
 *
 * WHY the package is `suggest`-ing Laravel rather than requiring it
 * ---------------------------------------------------------------------------
 * `php/standalone` serves applications with no framework at all, and those must
 * not be made to install Illuminate to render a header. This provider is the
 * only Laravel-aware entry point: Composer's auto-discovery loads it when
 * Laravel is present, and nothing loads it when Laravel is absent. Every method
 * here may therefore assume the framework, but nothing outside this file may.
 *
 * The 1.x provider is worth reading next to this one. It had:
 *
 *   - no `register()` body at all, and therefore no `mergeConfigFrom`, so every
 *     `config('wayne-ui.*')` lookup returned null on a fresh install and the
 *     package's own views rendered blanks until the developer published;
 *   - publish tags named `config`, `public`, `layouts` and `partials`, which are
 *     generic enough that `vendor:publish --tag=config` in an application with
 *     five packages publishes all five;
 *   - no commands, no Blade components, and no way to opt out of anything.
 */
class WayneUiServiceProvider extends ServiceProvider
{
    /**
     * Bindings. Runs for every request, so it stays cheap and touches no I/O
     * beyond the config merge.
     */
    public function register(): void
    {
        // THE FIX for 1.x's missing defaults. Merging at register time means
        // config('wayne-ui.template') is populated on a fresh `composer
        // require`, and a published config file only has to contain the keys
        // the application actually wants to change.
        $this->mergeConfigFrom(__DIR__.'/config/wayne-ui.php', 'wayne-ui');

        // `scoped`, not `singleton`. Both give one instance per request under
        // PHP-FPM, but `scoped` is additionally flushed by Laravel Octane
        // between requests. Breadcrumbs are per-request state, and 1.x's static
        // properties leaked from one request into the next under any persistent
        // worker: a user could be shown the previous user's page title.
        $this->app->scoped(Breadcrumbs::class, static fn (): Breadcrumbs => new Breadcrumbs);

        // A string alias as well as the class name, so `app('wayne-ui.breadcrumbs')`
        // works for code that would rather not import the class.
        $this->app->alias(Breadcrumbs::class, 'wayne-ui.breadcrumbs');

        // Same reasoning, same fix, for the table, card and radio-option ids
        // that are derived from a caption, a title or an option's own value:
        // one registry per request so two components deriving the same id
        // from the same input do not collide, and nothing to leak into the
        // next request under Octane. See WSU\WayneUi\Support\UniqueId.
        $this->app->scoped(UniqueId::class, static fn (): UniqueId => new UniqueId);
    }

    /**
     * Everything that needs other services to already exist.
     */
    public function boot(): void
    {
        $this->registerViews();
        $this->registerBladeDirectives();
        $this->registerMiddleware();

        if ($this->app->runningInConsole()) {
            $this->registerPublishing();

            $this->commands([
                InstallCommand::class,
            ]);
        }
    }

    /**
     * Views and Blade components.
     */
    protected function registerViews(): void
    {
        // `wayne-ui::` for anything addressed as a view: the breadcrumb
        // fragment the service renders, and any layout an application chooses
        // to extend directly.
        $this->loadViewsFrom(__DIR__.'/../resources/views', 'wayne-ui');

        // `<x-wsu::app-shell>`, `<x-wsu::form.input>`, and so on.
        //
        // WHY `wsu` and not `wayne-ui`: the prefix is typed on every component
        // in every template. Three characters that everyone at the university
        // already reads as "Wayne State" beats eight that have to be spelled
        // out, and it keeps the tag short enough that a component with three
        // attributes still fits on one line.
        //
        // WHY anonymous components: every component here is markup and props
        // with no behaviour worth a class. A class per component would be
        // twenty-odd files that exist only to declare constructor promotion,
        // and each one is a file an application has to read before it can
        // predict what the component renders.
        Blade::anonymousComponentPath(__DIR__.'/../resources/views/components', 'wsu');
    }

    /**
     * Blade directives.
     */
    protected function registerBladeDirectives(): void
    {
        // Replaces 1.x's global `navActive()` helper, which called
        // `starts_with()`, deleted in Laravel 9, so on any supported framework
        // version it is a fatal error raised while rendering the navigation of
        // every page. See WSU\WayneUi\Support\Nav for the full account.
        //
        // Emits a whole attribute so it can be dropped into a tag without a
        // surrounding @if, and emits nothing at all when inactive.
        Blade::directive(
            'navActive',
            static fn (string $expression): string => '<?php echo \\'.Nav::class."::attribute({$expression}); ?>"
        );

        // The trail, rendered wherever the layout wants it. Idempotent, so a
        // layout may use it more than once.
        Blade::directive(
            'breadcrumbs',
            static fn (): string => '<?php echo app(\\'.Breadcrumbs::class.'::class)->render(); ?>'
        );
    }

    /**
     * Middleware.
     *
     * Registered as an alias rather than pushed onto the `web` group. Sharing
     * Inertia props is something an application opts into by adding
     * `'wayne-ui'` to a group or a route, because a package that silently
     * rewrites every response's shared props is very hard to debug from the
     * application's side.
     */
    protected function registerMiddleware(): void
    {
        if (! $this->app->bound(Kernel::class)) {
            return;
        }

        $router = $this->app['router'];

        $router->aliasMiddleware('wayne-ui', HandleWayneUi::class);
    }

    /**
     * Publishable groups.
     *
     * WHY every tag is namespaced: 1.x published under `config`, `public`,
     * `layouts` and `partials`. Those are not names, they are nouns: running
     * `vendor:publish --tag=config` in an application with several packages
     * publishes all of them at once, and the developer has no way to ask for
     * only this package's. Prefixing with `wayne-ui-` makes each group
     * addressable on its own.
     */
    protected function registerPublishing(): void
    {
        $this->publishes([
            __DIR__.'/config/wayne-ui.php' => config_path('wayne-ui.php'),
        ], 'wayne-ui-config');

        // The prebuilt stylesheet, theme runtime, icon sprite, marks and fonts.
        // These are built once from packages/css/src for all four consumer
        // paths and committed under php/resources/dist, kept in step by
        // `node scripts/sync-example-assets.mjs` (--check fails the build if
        // it drifts). Laravel applications get them copied into public/.
        //
        // WHY committed here and not read from packages/css/dist directly: that
        // directory is build output, gitignored, and packages/ is export-ignore'd
        // out of the archive Packagist builds from a tag (.gitattributes). A
        // Composer install of this package never had packages/css/dist on disk,
        // so this realpath() always resolved to false for every real consumer,
        // this tag was never registered, `wayne-ui:install` reported the publish
        // step as done anyway, and every icon and mark 404'd. php/ is what
        // Composer actually ships, so the built copy has to live inside it. See
        // qa/claims/install-laravel-blade.md and ADR-0013 for the same reasoning
        // applied to a different deploy path.
        $assets = realpath(__DIR__.'/../resources/dist');

        if ($assets !== false) {
            $this->publishes([
                $assets => public_path('vendor/wayne-ui'),
            ], 'wayne-ui-assets');
        }

        // The Blade components themselves, for an application that needs to
        // change the markup rather than the props. Published into the standard
        // vendor override location, so the copies take precedence automatically.
        $this->publishes([
            __DIR__.'/../resources/views' => resource_path('views/vendor/wayne-ui'),
        ], 'wayne-ui-views');
    }

    /**
     * @return array<int, string>
     */
    public function provides(): array
    {
        return [
            Breadcrumbs::class,
            'wayne-ui.breadcrumbs',
        ];
    }
}
