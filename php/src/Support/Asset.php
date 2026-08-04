<?php

declare(strict_types=1);

namespace WSU\WayneUi\Support;

use Illuminate\Support\Str;

/**
 * Resolves the URLs of the published WayneUI assets.
 *
 * WHY a resolver instead of hardcoded paths in the Blade files
 * ---------------------------------------------------------------------------
 * The same components have to work for four different asset arrangements: a
 * plain `php artisan vendor:publish` into `public/vendor/wayne-ui`, a Vite
 * build that fingerprints the stylesheet, an application serving from a CDN,
 * and a sub-directory deployment where `/` is not the document root. Every one
 * of those changes only a URL, so the URL is the only thing that is configured
 * and the markup is identical in all four.
 *
 * 1.x wrote `/vendor/wayne-ui/css/wayne-ui.css` directly into its layout, which
 * broke under a sub-directory deploy and could not be pointed anywhere else
 * without publishing and editing the view.
 */
final class Asset
{
    /**
     * Resolve a configured asset path to a URL.
     *
     * Absolute URLs and protocol-relative URLs are passed through untouched, so
     * a CDN or a `//static.wayne.edu/...` value works without special-casing.
     * Everything else goes through `asset()` and therefore picks up
     * `APP_URL`, the sub-directory the app is served from, and any configured
     * asset host.
     */
    public static function url(string $key, ?string $default = null): string
    {
        $path = config("wayne-ui.assets.{$key}", $default);

        if (! is_string($path) || $path === '') {
            return (string) $default;
        }

        if (Str::startsWith($path, ['http://', 'https://', '//', 'data:'])) {
            return $path;
        }

        return asset($path);
    }

    /**
     * The URL of the icon sprite itself, with no fragment.
     *
     * The one thing every `<use href>` and the `data-wsu-sprite` attribute the
     * shell puts on `<html>` must never disagree about, because they are read by
     * two different mechanisms: the browser resolves a `<use>` by matching the
     * URL, and wayne-ui-theme.js fetches whatever `data-wsu-sprite` says. Both
     * therefore go through this one method so a `wayne-ui.assets.icons`
     * override, most often to a CDN, reaches both at once.
     */
    public static function sprite(): string
    {
        return self::url('icons');
    }

    /**
     * The `<use href>` target for an icon in the WayneUI sprite.
     *
     * A sprite reference rather than an inline `<svg>` per icon: the sprite is
     * fetched and parsed once and cached by the browser, where inlining repeats
     * every path in every response. The `wsu-` prefix is added here so call
     * sites say `name="menu"` and cannot half-remember whether the prefix is
     * included.
     */
    public static function icon(string $name): string
    {
        $name = Str::start(ltrim($name, '#'), 'wsu-');

        // Already prefixed names must not become `wsu-wsu-menu`.
        $name = Str::replaceStart('wsu-wsu-', 'wsu-', $name);

        return self::sprite().'#'.$name;
    }

    /**
     * A file inside the published marks directory (shield, wordmark, and so on).
     */
    public static function mark(string $file): string
    {
        $base = rtrim(self::url('marks'), '/');

        return $base.'/'.ltrim($file, '/');
    }

    /**
     * The stylesheet for a template.
     *
     * Public applications carry the official wayne.edu header and footer, whose
     * styles ship in a separate bundle; internal applications must not pay for
     * them. Which bundle to link is therefore a consequence of the template
     * choice and not a second thing to remember to set.
     */
    public static function stylesheet(string $template): string
    {
        return $template === 'public'
            ? self::url('css_public', '/vendor/wayne-ui/wayne-ui-official.css')
            : self::url('css', '/vendor/wayne-ui/wayne-ui.css');
    }

    /**
     * The favicon for a template. Public applications use the shield, internal
     * ones the wordmark, matching the two example templates.
     */
    public static function favicon(string $template): string
    {
        return $template === 'public'
            ? self::url('favicon_public', '/vendor/wayne-ui/marks/wsu-shield.svg')
            : self::url('favicon', '/vendor/wayne-ui/marks/wsu-wordmark.svg');
    }
}
