<?php

declare(strict_types=1);

namespace WSU\WayneUi\Support;

use Illuminate\Support\HtmlString;
use RuntimeException;

/**
 * Loads the official Wayne State masthead and footer markup.
 *
 * WHY THIS IS A LOADER AND NOT A BLADE TEMPLATE
 * ---------------------------------------------------------------------------
 * The university masthead and footer are `@waynestate/wsuheader` and
 * `@waynestate/wsufooter`. They are npm dependencies. They are not ours to fork,
 * to restyle, or to copy, and not copying it is the entire point of this class.
 *
 * WayneUI 1.x pasted a 2017 snapshot of the header into
 * `views/layouts/wsu-header.blade.php` and never updated it. The official
 * component has since renamed its wrapper element, and because the copy was
 * frozen in a Blade file nobody noticed for nine years: every 1.x application
 * has been shipping a masthead that stopped matching wayne.edu some time around
 * the Obama administration. A dependency cannot do that, because updating it is
 * `pnpm update` rather than an act of archaeology.
 *
 * So the markup is read at render time from the build output that
 * `packages/css/build.mjs` copies straight out of the npm package. Upgrading the
 * dependency and republishing the assets is the whole upgrade path, and there is
 * no second copy anywhere in this repository that could drift from the first.
 */
final class OfficialChrome
{
    /**
     * Per-process cache. The fragments are a few kilobytes and never change
     * within a request; re-reading them for every page render would be a
     * filesystem hit on the critical path for no benefit.
     *
     * @var array<string, string>
     */
    private static array $cache = [];

    public static function header(): HtmlString
    {
        return new HtmlString(self::fragment('official_header', 'official-header.html'));
    }

    public static function footer(): HtmlString
    {
        return new HtmlString(self::fragment('official_footer', 'official-footer.html'));
    }

    /**
     * Forget the cached fragments. For tests and long-running workers that
     * re-publish assets mid-process.
     */
    public static function flush(): void
    {
        self::$cache = [];
    }

    /**
     * Find and read one fragment.
     *
     * Looked for in the order an application is likely to have it:
     *
     *   1. wherever the config points, resolved inside public/: the normal
     *      case, put there by `vendor:publish --tag=wayne-ui-assets`;
     *   2. the package's own `packages/css/dist`: the monorepo and any project
     *      that installed from source without publishing yet.
     *
     * Deliberately no third fallback to embedded markup: a fallback copy is the
     * 1.x defect with extra steps, and it would be the copy nobody ever noticed
     * had gone stale.
     */
    private static function fragment(string $configKey, string $filename): string
    {
        $configured = config("wayne-ui.assets.{$configKey}", '/vendor/wayne-ui/'.$filename);

        $candidates = array_filter([
            is_string($configured) && $configured !== '' && ! str_contains($configured, '://')
                ? public_path(ltrim($configured, '/'))
                : null,
            realpath(__DIR__.'/../../../packages/css/dist/'.$filename) ?: null,
        ]);

        foreach ($candidates as $path) {
            if (isset(self::$cache[$path])) {
                return self::$cache[$path];
            }

            if (is_file($path) && is_readable($path)) {
                return self::$cache[$path] = trim((string) file_get_contents($path));
            }
        }

        // Rendering nothing would silently ship a public application with no
        // university identity, which is exactly the thing the public template
        // exists to guarantee. Fail loudly and say how to fix it.
        throw new RuntimeException(
            "The official Wayne State chrome ({$filename}) was not found.\n".
            "It ships with @waynestate/wsuheader and @waynestate/wsufooter and is copied into\n".
            "packages/css/dist by the CSS build. Publish it with:\n\n".
            "    php artisan vendor:publish --tag=wayne-ui-assets\n\n".
            'Looked in: '.implode(', ', $candidates)
        );
    }
}
