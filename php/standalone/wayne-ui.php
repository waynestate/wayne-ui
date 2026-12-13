<?php

declare(strict_types=1);

/**
 * WayneUI 2.0, the framework-free path.
 * =============================================================================
 *
 * One file. No namespace, no autoloader, no Composer, no framework:
 *
 *     require_once __DIR__.'/wayne-ui.php';
 *
 * is the entire installation. Everything below is a plain function in the global
 * namespace behind a `wsu_` prefix, because that is the only thing a 2003-vintage
 * PHP application can consume. The university runs a lot of those, in production,
 * still being maintained.
 *
 * WHY THIS FILE EXISTS
 * -----------------------------------------------------------------------------
 * WayneUI 1.x shipped as a Laravel package and nothing else. Every application
 * that was not a modern Laravel application was told, in effect, to rewrite
 * itself first. So they did not adopt it, and the estate ended up with a design
 * system that covered the newest tenth of it. The audience this file serves is
 * the other nine tenths: a `.php` file in a web root, an Apache alias, a script
 * that has been correct for fifteen years and has no reason to change.
 *
 * The markup here is not "similar to" the Blade and Vue paths. It is the same
 * markup, checked against contract/markup-contract.json by
 * php/tests/StandaloneTest.php, which is extracted from
 * apps/examples/static-html/*.html. If the templates change, that test fails
 * until this file changes too.
 *
 * HOW IT IS SHAPED
 * -----------------------------------------------------------------------------
 * Every `wsu_*` component function RETURNS a string and prints nothing, and that
 * includes `wsu_shell_start()`. A mixture of "some print, some return" is the
 * API that produces output in the wrong order at 4pm on a Friday. So the call is
 * always:
 *
 *     <?= wsu_shell_start([...]) ?>
 *     <?= wsu_alert(['variant' => 'warning', 'title' => 'Hold', 'body' => '...']) ?>
 *     <?= wsu_shell_end() ?>
 *
 * and anything returned can be captured, tested, cached or concatenated.
 *
 * ESCAPING
 * -----------------------------------------------------------------------------
 * Every value is passed through htmlspecialchars() on the way out. There is no
 * "unescaped by default" mode and no global switch to turn escaping off. The one
 * way to emit raw HTML is an option key ending in `_html`, which is named that
 * way so it is visible at the call site and greppable across a codebase:
 *
 *     'title'      => '<b>escaped</b>'      renders the tags as text
 *     'title_html' => '<b>trusted</b>'      renders bold
 *
 * URLs additionally go through wsu_url(), because htmlspecialchars() does not
 * make `javascript:alert(1)` safe to put in an href.
 *
 * @see apps/examples/raw-php  a complete working application using this file
 * @see php/standalone/templates  the same output as includable partials
 */

/*
|------------------------------------------------------------------------------
| Loading this file twice
|------------------------------------------------------------------------------
|
| Everything below is declared inside `if (! function_exists('wsu_e'))`, and that
| block is the only reason a second load of this file is a no-op.
|
| The obvious guard does not work:
|
|     if (defined('WSU_WAYNE_UI')) { return; }
|
| PHP binds unconditionally declared top-level functions when it COMPILES an
| included file, before a single statement in it runs. A second `require` of this
| file therefore fatals with "Cannot redeclare wsu_e()" while the guard that was
| meant to prevent it sits at line 91, never reached. Conditional declarations
| are bound at runtime instead, so wrapping them is what actually works.
|
| The cost is one level of indentation on about 1,700 lines. What it buys is a
| library that cannot fatal an application whose home-grown loader says `require`
| rather than `require_once`, and that describes a lot of the code this file
| exists to serve.
|
| The constant is for detection and version checks, not for guarding.
|
*/

if (! defined('WSU_WAYNE_UI')) {
    /** The WayneUI release this file belongs to. */
    define('WSU_WAYNE_UI', '2.1.0');
}

if (! function_exists('wsu_e')) {

    /*
    |------------------------------------------------------------------------------
    | Options
    |------------------------------------------------------------------------------
    */

    /**
     * The option defaults.
     *
     * Every one of these is chosen so that calling `wsu_shell_start([])` with no
     * arguments at all produces a valid, accessible, correctly branded page. An
     * application should have to configure what is genuinely its own: its name,
     * its navigation, its assets. Nothing else.
     *
     * @return array<string, mixed>
     */
    function wsu_defaults(): array
    {
        return [
            // ------------------------------------------------------------ document
            'template' => 'internal',   // 'internal' | 'public'
            'lang' => 'en',
            'title' => null,            // defaults to heading + separator + app name
            // The same default as config/wayne-ui.php, so a page title reads the
            // same whichever path rendered it.
            'title_separator' => ' | ',
            'description' => null,
            'head_html' => null,        // RAW: extra <head> content, yours to trust
            'main' => 'main',           // id of <main>, and the skip link target
            'skip_link' => true,
            // A per-response value to allow the pre-paint theme script under a
            // Content-Security-Policy that has no 'unsafe-inline'. Null means no
            // nonce attribute at all, so a page with no policy of its own is
            // unaffected. Mint a fresh one per request and put the same value on
            // the response header's script-src; see the raw PHP guide's
            // Content-Security-Policy section.
            'csp_nonce' => null,

            // ----------------------------------------------------------- identity
            'app_name' => 'Application',
            'home' => '/',
            'university_url' => 'https://wayne.edu/',

            // ------------------------------------------------------------- assets
            // Where the browser fetches wayne-ui.css, icons.svg and the marks from.
            'assets' => 'assets/wayne-ui',
            // Per-asset overrides, so one of these (icons.svg most often, to put
            // the sprite on a CDN) can live somewhere else without moving the
            // rest. Same vocabulary as the 'css', 'css_public', 'theme_js',
            // 'icons', 'marks' and 'favicon' keys under assets.* in
            // config/wayne-ui.php, so the two paths cannot drift on what an
            // override is called. Anything left null resolves against 'assets'
            // above, so an application that sets only 'assets' sees no change.
            'assets_css' => null,
            'assets_css_public' => null,
            'assets_theme_js' => null,
            'assets_icons' => null,
            'assets_marks' => null,
            'assets_favicon' => null,
            // Where PHP reads the official masthead/footer fragments from on disk.
            // Only the public template needs it; null means "work it out".
            'dist_path' => null,

            // --------------------------------------------------------- navigation
            'route' => null,            // the current path or route key
            'nav' => [],                // [['label' =>, 'url' =>, 'current' =>?], …]
            'sidebar' => [],            // flat items, or [['heading' =>, 'items' => []], …]
            'sidebar_label' => 'Sections',
            'sidebar_id' => 'app-sidebar',
            // Label for the drawer's own copy of `nav`, below. There is no
            // heading text to attach an aria-labelledby to, the way the
            // groups above it have, because this is not new content: it is
            // the same items wsu_app_bar() already rendered, repeated for the
            // one range of widths where the bar's own copy is hidden.
            'sidebar_nav_label' => 'Primary',
            'breadcrumbs' => [],        // [['label' =>, 'url' =>?], …]

            // ------------------------------------------------------------- search
            'search' => true,
            'search_id' => 'app-search',
            'search_label' => 'Search this application',
            'search_placeholder' => 'Search',
            'search_action' => null,
            'search_method' => 'get',
            'search_name' => 'q',
            'search_value' => null,
            'search_hint' => null,      // null => the default Cmd/Ctrl+K wording
            'search_hotkey' => true,

            // -------------------------------------------------------------- chrome
            'user' => null,             // AccessID or display name, or null
            'theme_toggle' => true,

            // --------------------------------------------------------- page header
            'heading' => null,          // defaults to the last breadcrumb
            'subheading' => null,
            'actions_html' => null,     // RAW: buttons for the page header

            // -------------------------------------------------------- environment
            'env' => null,              // 'staging', 'local', 'production', …
            'env_ribbon' => null,       // true/false forces; null decides from `env`
            'env_label' => null,
            'env_production' => ['production', 'prod', 'live'],

            // ------------------------------------------------------------- footer
            'footer' => true,
            'footer_mark' => true,
            'footer_mark_alt' => 'Warrior Strong',
            'footer_links' => [
                ['label' => 'wayne.edu', 'url' => 'https://wayne.edu/'],
                ['label' => 'Help Desk', 'url' => 'https://tech.wayne.edu/'],
                ['label' => 'Accessibility', 'url' => 'https://wayne.edu/accessibility/'],
                ['label' => 'Privacy and University Policies', 'url' => 'https://wayne.edu/policies'],
            ],
            'copyright' => null,
        ];
    }

    /**
     * Read, merge or reset the process-wide options.
     *
     * A static inside a function rather than a global variable: a global named
     * `$wsu_options` is one `extract()` or one sloppy `global` away from being
     * clobbered by the host application, and this file is going to live inside host
     * applications whose conventions we do not control.
     *
     * @param  array<string, mixed>  $merge
     * @return array<string, mixed>
     */
    function wsu_options(array $merge = [], bool $reset = false): array
    {
        static $options = null;

        if ($options === null || $reset) {
            $options = wsu_defaults();
        }

        if ($merge !== []) {
            $options = array_replace($options, $merge);
        }

        return $options;
    }

    /**
     * Set options ahead of time, e.g. in a shared bootstrap include, so that
     * individual pages only pass what differs.
     *
     * @param  array<string, mixed>  $options
     */
    function wsu_configure(array $options): void
    {
        wsu_options($options);
    }

    /** One option, with a fallback for keys the caller invented. */
    function wsu_option(string $key, mixed $default = null): mixed
    {
        $options = wsu_options();

        return array_key_exists($key, $options) ? $options[$key] : $default;
    }

    /**
     * Back to the defaults. For tests, and for long-running workers (RoadRunner,
     * FrankenPHP) where one request's options must not leak into the next.
     *
     * @return array<string, mixed>
     */
    function wsu_reset(): array
    {
        wsu_unique_id('', true);

        return wsu_options([], true);
    }

    /**
     * Per-call options: the stored options with this call's overrides on top,
     * without persisting them.
     *
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    function wsu_resolve(array $overrides = []): array
    {
        return $overrides === [] ? wsu_options() : array_replace(wsu_options(), $overrides);
    }

    /*
    |------------------------------------------------------------------------------
    | Escaping
    |------------------------------------------------------------------------------
    */

    /**
     * Escape a value for HTML text or an attribute value.
     *
     * ENT_QUOTES because a value that is safe between tags and unsafe inside a
     * single-quoted attribute is the classic way an "escaped" template still gets
     * you. ENT_SUBSTITUTE because invalid UTF-8 must not silently return an empty
     * string. An escaper that returns "" on bad input turns an encoding bug into
     * a blank page, and blank output is the one failure nobody notices in review.
     */
    function wsu_e(mixed $value): string
    {
        if ($value === null || is_bool($value)) {
            return '';
        }

        if (is_array($value)) {
            $value = implode(' ', array_map('strval', $value));
        }

        return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE | ENT_HTML5, 'UTF-8');
    }

    /**
     * Escape a URL for an href or src.
     *
     * htmlspecialchars() does nothing about `javascript:alert(1)`. The string
     * contains no characters it encodes, so it survives escaping intact and runs
     * on click. Anything whose scheme is not on the allow-list is replaced with `#`,
     * which is inert and visibly wrong rather than quietly dangerous.
     *
     * Relative URLs, fragments, query strings and protocol-relative URLs all pass
     * through: they cannot carry a scheme, so they cannot carry a dangerous one.
     *
     * The scheme is checked against the string a browser will parse, not the one
     * that arrived. A browser drops every tab, newline and carriage return in a
     * URL before it looks at the scheme, so `java` newline `script:` reaches it as
     * `javascript:` while matching no scheme pattern on the way in. Checking the
     * raw string means the guard reads that as "no scheme, nothing to check" and
     * waves through the exact thing it exists to stop.
     */
    function wsu_url(?string $url, string $fallback = '#'): string
    {
        $url = (string) $url;

        // What the browser will see: interior tab, newline and carriage return
        // removed, then leading and trailing C0 controls and spaces stripped.
        $url = str_replace(["\t", "\n", "\r"], '', $url);
        $url = trim($url, " \x00..\x20");

        if ($url === '') {
            return wsu_e($fallback);
        }

        // A scheme is everything before the first ":" that comes before any "/",
        // "?" or "#". No colon in that region means no scheme, so nothing to check.
        if (preg_match('/^([a-z][a-z0-9+.\-]*):/i', $url, $match)) {
            $prefix = substr($url, 0, (int) strpos($url, ':'));
            $delimiter = strcspn($url, '/?#');

            if (strlen($prefix) < $delimiter) {
                $allowed = ['http', 'https', 'mailto', 'tel', 'ftp'];

                if (! in_array(strtolower($match[1]), $allowed, true)) {
                    return wsu_e($fallback);
                }
            }
        }

        return wsu_e($url);
    }

    /**
     * One URL attribute, already escaped by wsu_url().
     *
     * wsu_url() does not return a raw value for wsu_attrs() to escape a second
     * time: it returns the finished attribute value, htmlspecialchars() already
     * applied, ready to sit inside quotes. Handing that string to wsu_attrs()
     * anyway escapes it again, and every "&" in a query string becomes
     * "&amp;amp;": the second parameter is gone and a link with `?a=1&b=2`
     * no longer carries `b` anywhere a browser can read it back out. This is
     * the one place a URL is allowed to become an attribute; a call site that
     * needs an href, a src or a form action alongside a wsu_attrs() call
     * builds it here instead of adding it to that array.
     */
    function wsu_url_attr(string $name, ?string $url, string $fallback = '#'): string
    {
        return ' '.$name.'="'.wsu_url($url, $fallback).'"';
    }

    /**
     * Render an attribute list.
     *
     * `true` emits a bare boolean attribute (`hidden`), `null` and `false` emit
     * nothing at all. That last part matters: `aria-current="false"` is not the same
     * as no `aria-current`, and some assistive technology announces it.
     *
     * Attribute NAMES are filtered rather than escaped, because there is no escaping
     * that makes an arbitrary name safe. `foo" onclick="x` as a name breaks out
     * of the tag no matter what is done to the value.
     *
     * @param  array<string, mixed>  $attributes
     */
    function wsu_attrs(array $attributes): string
    {
        $out = '';

        foreach ($attributes as $name => $value) {
            if ($value === null || $value === false || $value === '') {
                continue;
            }

            if (! is_string($name) || ! preg_match('/^[A-Za-z_:][A-Za-z0-9_:.\-]*$/', $name)) {
                continue;
            }

            $out .= $value === true
                ? ' '.$name
                : ' '.$name.'="'.wsu_e($value).'"';
        }

        return $out;
    }

    /**
     * A class attribute from a map of class => condition, dropping the falsey ones.
     *
     * @param  array<int|string, mixed>  $classes
     */
    function wsu_classes(array $classes): string
    {
        $keep = [];

        foreach ($classes as $class => $condition) {
            if (is_int($class)) {
                $class = (string) $condition;
                $condition = $class !== '';
            }

            if ($condition) {
                $keep[] = (string) $class;
            }
        }

        return implode(' ', $keep);
    }

    /**
     * A lowercase, hyphenated id fragment.
     *
     * Used for the ids that tie a sidebar heading to its list through
     * aria-labelledby. Deliberately ASCII-only and deliberately never empty: an
     * `aria-labelledby=""` resolves to nothing and is worse than no association.
     */
    function wsu_slug(string $value, string $fallback = 'section'): string
    {
        $slug = strtolower(trim(preg_replace('/[^A-Za-z0-9]+/', '-', $value) ?? '', '-'));

        return $slug === '' ? $fallback : $slug;
    }

    /**
     * A copy of $base guaranteed not to collide with one already handed out
     * by this function on this page.
     *
     * wsu_table_start() derives an id from a slug of the caption, and two
     * tables captioned the same thing derive the same id. Both regions'
     * `aria-labelledby` then resolve to whichever `<caption>` comes first in
     * the DOM, and the second table's accessible name is silently wrong. This
     * disambiguates without asking the caller to notice or supply an id.
     *
     * Reset alongside the rest of the process-wide state in wsu_reset(), for
     * the same reason wsu_options() is: a long-running worker (RoadRunner,
     * FrankenPHP) must not carry one request's ids into the next.
     */
    function wsu_unique_id(string $base, bool $reset = false): string
    {
        static $seen = [];

        if ($reset) {
            $seen = [];

            return $base;
        }

        if (! isset($seen[$base])) {
            $seen[$base] = 1;

            return $base;
        }

        $seen[$base]++;

        return $base.'-'.$seen[$base];
    }

    /*
    |------------------------------------------------------------------------------
    | Assets
    |------------------------------------------------------------------------------
    */

    /**
     * Is this value already a full URL: absolute, protocol-relative, or a
     * data: URI?
     *
     * The same four prefixes as WSU\WayneUi\Support\Asset::url(), checked in the
     * same order, so the framework-free path and the Laravel path cannot drift on
     * what counts as "already a URL".
     */
    function wsu_is_absolute_url(string $value): bool
    {
        foreach (['http://', 'https://', '//', 'data:'] as $prefix) {
            if (str_starts_with($value, $prefix)) {
                return true;
            }
        }

        return false;
    }

    /**
     * The URL of a published WayneUI asset.
     *
     * The base is a single option because the four arrangements this has to survive
     * (a folder next to the script, a document root alias, a sub-directory
     * deploy, a CDN) differ only in that one string. 1.x wrote
     * `/vendor/wayne-ui/css/...`
     * straight into its layout and broke on the third of those.
     *
     * Anything already absolute is passed through untouched. The absolute check
     * runs before ltrim(), not after: ltrim('/', ...) on a protocol-relative
     * value like `//cdn.example.edu/x` strips the leading slashes it exists to
     * detect, and the value would be wrongly joined to the base instead of
     * passed through.
     */
    function wsu_asset(string $path, ?array $opts = null): string
    {
        if (wsu_is_absolute_url($path)) {
            return $path;
        }

        $options = $opts ?? wsu_options();
        $path = ltrim($path, '/');

        $base = rtrim((string) ($options['assets'] ?? ''), '/');

        return $base === '' ? $path : $base.'/'.$path;
    }

    /**
     * Resolve one published asset, honouring its per-asset override before
     * falling back to the shared `assets` base.
     *
     * The override is looked up under $key ('assets_icons', 'assets_css', ...)
     * and, when set, replaces $default as the path handed to wsu_asset(). An
     * absolute override (a CDN URL) is returned untouched, exactly like the
     * base; a relative one is still resolved against `assets`, so an override
     * can rename a file without needing a base of its own too.
     *
     * This is what makes a per-asset config key actually reach the call
     * sites: wsu_icon_href(), wsu_mark(), wsu_stylesheet() and wsu_favicon()
     * all resolve through here, so a caller that never mentions the override
     * (every wsu_icon() call site, for one) still picks it up through the
     * shared options the way `assets` itself always has.
     */
    function wsu_asset_key(string $key, string $default, ?array $opts = null): string
    {
        $options = $opts ?? wsu_options();
        $override = $options[$key] ?? null;

        return wsu_asset(is_string($override) && $override !== '' ? $override : $default, $options);
    }

    /**
     * The URL of the icon sprite itself, with no fragment.
     *
     * The one thing wsu_icon_href()'s `<use href>` and the `data-wsu-sprite`
     * attribute wsu_shell_start() puts on `<html>` must never disagree about:
     * the browser resolves a `<use>` by matching the URL, and
     * wayne-ui-theme.js fetches whatever `data-wsu-sprite` says. Both go
     * through this one function so an `assets_icons` override, most often to a
     * CDN, reaches both at once.
     */
    function wsu_sprite_url(?array $opts = null): string
    {
        return wsu_asset_key('assets_icons', 'icons.svg', $opts);
    }

    /**
     * The `<use href>` target for one icon in the sprite.
     *
     * The `wsu-` prefix is added here so call sites say `wsu_icon('menu')` and
     * cannot half-remember whether the prefix is included; passing `wsu-menu`
     * works too and does not become `wsu-wsu-menu`.
     */
    function wsu_icon_href(string $name, ?array $opts = null): string
    {
        $name = ltrim(trim($name), '#');

        if (! str_starts_with($name, 'wsu-')) {
            $name = 'wsu-'.$name;
        }

        return wsu_sprite_url($opts).'#'.$name;
    }

    /**
     * A file inside the published marks directory.
     */
    function wsu_mark(string $file, ?array $opts = null): string
    {
        $options = $opts ?? wsu_options();
        $base = rtrim(wsu_asset_key('assets_marks', 'marks', $options), '/');

        return $base.'/'.ltrim($file, '/');
    }

    /**
     * The stylesheet bundle for a template.
     *
     * Public applications carry the official wayne.edu header and footer, whose
     * styles ship in a separate bundle; internal applications must not pay for
     * them. Which bundle to link is a consequence of the template choice, never a
     * second thing to remember to set. Those two getting out of step is how you
     * ship an unstyled masthead.
     */
    function wsu_stylesheet(?array $opts = null): string
    {
        $options = $opts ?? wsu_options();
        $public = ($options['template'] ?? 'internal') === 'public';

        if ($public) {
            wsu_require_official_css($options);

            return wsu_asset_key('assets_css_public', 'wayne-ui-official.css', $options);
        }

        return wsu_asset_key('assets_css', 'wayne-ui.css', $options);
    }

    /** The favicon for a template: the shield in public, the wordmark internally. */
    function wsu_favicon(?array $opts = null): string
    {
        $options = $opts ?? wsu_options();
        $public = ($options['template'] ?? 'internal') === 'public';
        $default = $public ? 'wsu-shield.svg' : 'wsu-wordmark.svg';

        $override = $options['assets_favicon'] ?? null;

        return is_string($override) && $override !== ''
            ? wsu_asset($override, $options)
            : wsu_mark($default, $options);
    }

    /*
    |------------------------------------------------------------------------------
    | Current page
    |------------------------------------------------------------------------------
    */

    /**
     * Is this navigation item the page currently being viewed?
     *
     * Resolution order, most explicit first:
     *
     *   'current' => true|false     the caller has already decided
     *   'match'   => '/courses*'    an explicit pattern, `*` allowed
     *   'url'     => '/courses'     compared to the `route` option
     *
     * WHY the match is exact unless a `*` is written: 1.x used a prefix test
     * (`starts_with()`), which made `courses` match `coursesAdmin` and lit up two
     * navigation items at once. A wildcard is one character to type and it says what
     * was meant.
     *
     * @param  array<string, mixed>  $item
     */
    function wsu_is_current(array $item, ?string $route): bool
    {
        if (array_key_exists('current', $item) && is_bool($item['current'])) {
            return $item['current'];
        }

        $pattern = (string) ($item['match'] ?? $item['current'] ?? $item['url'] ?? '');

        if ($pattern === '' || $route === null || $route === '') {
            return false;
        }

        if (! str_contains($pattern, '*')) {
            return rtrim($pattern, '/') === rtrim($route, '/');
        }

        $regex = '#^'.str_replace('\*', '.*', preg_quote($pattern, '#')).'$#';

        return (bool) preg_match($regex, $route);
    }

    /**
     * `'page'` when current, otherwise null, ready to hand to wsu_attrs(), which
     * drops the attribute entirely rather than emitting `aria-current="false"`.
     *
     * The current item is marked with aria-current and never with an `.active`
     * class. chrome.css styles the attribute directly, so the visual state and the
     * accessible state are one fact and cannot drift apart.
     *
     * @param  array<string, mixed>  $item
     */
    function wsu_current(array $item, ?string $route): ?string
    {
        return wsu_is_current($item, $route) ? 'page' : null;
    }

    /*
    |------------------------------------------------------------------------------
    | Icons
    |------------------------------------------------------------------------------
    */

    /**
     * An icon from the WayneUI sprite.
     *
     * A sprite reference rather than an inline `<svg>` per icon: the sprite is one
     * request, parsed once and cached, where inlining repeats every path in every
     * response, and a page with a sidebar, a breadcrumb trail and a table of
     * status icons repeats a lot of them.
     *
     * aria-hidden by default, because nearly every icon here sits beside its own
     * label ("Export" next to a download glyph) and announcing both makes a screen
     * reader say the same thing twice. Pass `label` for the rare icon that is the
     * only thing carrying the meaning; it becomes role="img" with a name.
     *
     * @param  array<string, mixed>  $attributes  extra attributes; `label` and `class` are special
     */
    function wsu_icon(string $name, array $attributes = []): string
    {
        $label = $attributes['label'] ?? null;
        unset($attributes['label']);

        $class = trim('wsu-icon '.(string) ($attributes['class'] ?? ''));
        unset($attributes['class']);

        $naming = $label !== null && $label !== ''
            ? ['role' => 'img', 'aria-label' => $label]
            : ['aria-hidden' => 'true'];

        return '<svg class="'.wsu_e($class).'"'.wsu_attrs($naming + $attributes).'>'
            .'<use href="'.wsu_e(wsu_icon_href($name)).'"/></svg>';
    }

    /*
    |------------------------------------------------------------------------------
    | The pre-paint theme script
    |------------------------------------------------------------------------------
    */

    /**
     * The inline snippet that applies the stored theme before first paint.
     *
     * TWO THINGS ABOUT THIS ARE NOT NEGOTIABLE.
     *
     * It is inline and synchronous. An external script, even a blocking one, is a
     * round trip during which the wrong theme is already on screen. Without this the
     * page renders light and then flips for anyone who has chosen dark, which is an
     * unpleasant flash for everyone and a genuine problem for anyone sensitive to
     * sudden luminance changes.
     *
     * It follows `prefers-color-scheme` and falls back to light. An explicit choice
     * stored under `wsu-theme` always wins, including over a later change to the OS
     * setting. Someone who has already set their machine to dark should not have to
     * say so again in every application. Anything unrecognised in storage is
     * discarded rather than trusted, so a corrupted value cannot strand someone in a
     * theme they did not pick, but discarding it falls through to the OS preference,
     * not straight to light.
     *
     * Byte for byte the snippet from apps/examples/static-html/*.html when no
     * nonce is given, so there is nothing to escape beyond the nonce itself.
     *
     * A raw PHP page has a server, so a per-response nonce is the right way to
     * let a Content-Security-Policy allow this one inline script without
     * `'unsafe-inline'`. Pass the same value you put on the response header's
     * `script-src`, freshly generated on every request; a value baked in once
     * and reused is not a nonce and protects nothing.
     */
    function wsu_theme_script(?string $nonce = null): string
    {
        $nonceAttr = ($nonce !== null && $nonce !== '') ? ' nonce="'.wsu_e($nonce).'"' : '';

        ob_start(); ?>
<script<?= $nonceAttr ?>>
  (function () {
    try {
      var stored = localStorage.getItem('wsu-theme')
      var dark = stored === 'wsu-dark' || (stored !== 'wsu' &&
          matchMedia('(prefers-color-scheme: dark)').matches)
      var root = document.documentElement
      root.setAttribute('data-theme', dark ? 'wsu-dark' : 'wsu')
      root.classList.add(dark ? 'dark' : 'light')
      root.style.colorScheme = dark ? 'dark' : 'light'
    } catch (e) {}
  })()
</script>
<?php return (string) ob_get_clean();
    }

    /*
    |------------------------------------------------------------------------------
    | Landmarks and chrome
    |------------------------------------------------------------------------------
    */

    /**
     * WCAG 2.4.1, Bypass Blocks.
     *
     * First thing in the tab order, invisible until focused. Emitted before
     * anything else in `<body>`, because a skip link that comes after the navigation
     * it exists to skip is decoration.
     */
    function wsu_skip_link(?string $target = null, string $label = 'Skip to main content'): string
    {
        $target = ltrim($target ?? (string) wsu_option('main', 'main'), '#');

        return '<a class="wsu-skip-link" href="#'.wsu_e($target).'">'.wsu_e($label).'</a>';
    }

    /**
     * Should the non-production ribbon render?
     *
     * Fails closed. No environment information means no ribbon: a ribbon that
     * appears in production because the option was never set is a ribbon everyone
     * learns to ignore, and then it is worth nothing anywhere.
     *
     * @param  array<string, mixed>|null  $opts
     */
    function wsu_env_visible(?array $opts = null): bool
    {
        $options = $opts ?? wsu_options();

        if (is_bool($options['env_ribbon'] ?? null)) {
            return $options['env_ribbon'];
        }

        $env = $options['env'] ?? null;

        if (! is_string($env) || $env === '') {
            return false;
        }

        $production = array_map('strval', (array) ($options['env_production'] ?? ['production']));

        return ! in_array($env, $production, true);
    }

    /**
     * Non-production indicator.
     *
     * WHY the words matter more than the colour: 1.x signalled a non-production
     * environment by turning the whole navigation bar maroon. That is information
     * conveyed by colour alone, a WCAG 1.4.1 failure, and in practice it leaves anyone
     * who cannot tell the two greens apart with no way to know whether the student
     * record on screen is real. The colour is kept as the familiar cue; the strip
     * says what it means.
     *
     * role="status" rather than role="alert": this is a standing condition, not an
     * event. An alert would interrupt whatever the screen reader was saying on every
     * single page load.
     *
     * @param  array<string, mixed>  $opts
     */
    function wsu_env_ribbon(array $opts = []): string
    {
        $o = wsu_resolve($opts);

        if (! wsu_env_visible($o)) {
            return '';
        }

        // The wording, including the dash, is what
        // apps/examples/static-html/index.html says. It is product copy shared
        // with the Blade and Vue paths, not prose, so it is reproduced exactly.
        $label = $o['env_label'] ?? ucfirst((string) ($o['env'] ?? 'unknown')).'. Data here is not real';

        return '<div class="wsu-env-ribbon" role="status">'
            .wsu_icon('triangle-alert')
            .' '.wsu_e($label)
            .'</div>';
    }

    /*
    |------------------------------------------------------------------------------
    | The official university chrome
    |------------------------------------------------------------------------------
    */

    /**
     * Locate one of the official chrome fragments on disk.
     *
     * WHY THE MARKUP IS READ AND NOT WRITTEN OUT HERE
     * -----------------------------------------------------------------------------
     * The masthead and footer are `@waynestate/wsuheader` and `@waynestate/wsufooter`.
     * They are dependencies. They are not ours to fork, to restyle, or (the point
     * of this function) to copy.
     *
     * 1.x pasted a 2017 snapshot of the header into a Blade template and never
     * updated it. The official component has since renamed its wrapper element, and
     * because the copy was frozen in a template nobody noticed for nine years: every
     * 1.x application has been shipping a masthead that stopped matching wayne.edu
     * some time around the Obama administration. So there is deliberately no
     * embedded fallback copy in this file either. A fallback copy is the 1.x defect
     * with extra steps, and it would be the copy nobody ever noticed had gone stale.
     *
     * @param  array<string, mixed>|null  $opts
     */
    function wsu_official_fragment(string $filename, ?array $opts = null): string
    {
        static $cache = [];

        $options = $opts ?? wsu_options();
        $candidates = wsu_official_asset_candidates($filename, $options);

        foreach ($candidates as $path) {
            if (isset($cache[$path])) {
                return $cache[$path];
            }

            if (is_file($path) && is_readable($path)) {
                return $cache[$path] = trim((string) file_get_contents($path));
            }
        }

        // Rendering nothing would silently ship a public application with no
        // university identity, which is exactly the thing the public template exists
        // to guarantee. Fail loudly, and say how to fix it.
        throw wsu_official_asset_missing($filename, $candidates);
    }

    /**
     * Where wsu_masthead(), wsu_university_footer() and wsu_require_official_css()
     * all look for an official-chrome file, in order:
     *
     *   1. an explicit 'dist_path' option;
     *   2. the document root plus the configured 'assets' base, the normal case
     *      for an application that copied packages/css/dist into its web root;
     *   3. this repository's own build output, for the monorepo itself and for
     *      anyone who installed from source without publishing anything yet.
     *
     * One list, shared by every caller, so a change to the search order only
     * has to be made once.
     *
     * @param  array<string, mixed>  $options
     * @return array<int, string>
     */
    function wsu_official_asset_candidates(string $filename, array $options): array
    {
        $candidates = [];

        if (is_string($options['dist_path'] ?? null) && $options['dist_path'] !== '') {
            $candidates[] = rtrim($options['dist_path'], '/').'/'.$filename;
        }

        $root = $_SERVER['DOCUMENT_ROOT'] ?? '';
        $base = (string) ($options['assets'] ?? '');

        if ($root !== '' && $base !== '' && ! preg_match('#^(https?:)?//#i', $base)) {
            $candidates[] = rtrim($root, '/').'/'.trim($base, '/').'/'.$filename;
        }

        $candidates[] = __DIR__.'/../../packages/css/dist/'.$filename;

        return $candidates;
    }

    /**
     * The one message every missing official-chrome file fails with, so the
     * header, the footer and the stylesheet are indistinguishable in how loudly
     * they fail, not only in that they do.
     *
     * @param  array<int, string>  $candidates
     */
    function wsu_official_asset_missing(string $filename, array $candidates): RuntimeException
    {
        return new RuntimeException(
            "WayneUI: the official Wayne State chrome ({$filename}) was not found.\n".
            "It ships with @waynestate/wsuheader and @waynestate/wsufooter and is copied into\n".
            "packages/css/dist by the CSS build. Copy that directory next to your application\n".
            "and point the 'assets' option at it, or set 'dist_path' to where it lives.\n\n".
            'Looked in: '.implode(', ', $candidates)
        );
    }

    /**
     * Fail the way wsu_masthead() and wsu_university_footer() do when their file
     * is missing, before wsu_stylesheet() ever writes the <link> that points at
     * it.
     *
     * wayne-ui-official.css is not read server-side; it is only ever a
     * `<link href>` the browser requests on its own, so unlike the two HTML
     * fragments PHP has no reason to open the file at all. Left unchecked, that
     * meant a missing copy rendered `HTTP 200` with an unstyled, identity-free
     * public page instead of the loud failure the other two files give: the
     * worse outcome, because a thrown exception is a developer noticing in ten
     * seconds and a silent 200 is a public page with no university identity on
     * it that nobody notices until somebody outside does. Checked here, on disk,
     * the same way, so all three files the public template depends on fail
     * alike.
     *
     * An absolute 'assets_css_public' override (a CDN URL) is exempt: there is
     * nothing on this server to check, the same reason wsu_asset() passes an
     * absolute path through untouched everywhere else.
     *
     * @param  array<string, mixed>  $options
     */
    function wsu_require_official_css(array $options): void
    {
        $filename = 'wayne-ui-official.css';
        $override = $options['assets_css_public'] ?? null;

        if (is_string($override) && $override !== '' && wsu_is_absolute_url($override)) {
            return;
        }

        foreach (wsu_official_asset_candidates($filename, $options) as $path) {
            if (is_file($path) && is_readable($path)) {
                return;
            }
        }

        throw wsu_official_asset_missing($filename, wsu_official_asset_candidates($filename, $options));
    }

    /**
     * The university masthead, for publicly reachable applications.
     *
     * Two variants, and the default is the right one almost always:
     *
     *   official  (default) the real wayne.edu masthead, read from the official
     *             chrome build. Its own search field searches the university
     *             website, a different control with a different job from the
     *             application's search below it, which is why the public
     *             template's own search is an expanding icon rather than a
     *             second permanent box beside it.
     *
     *   native    a WayneUI rendering of the same idea using the .wsu-masthead
     *             classes in chrome.css, for a page that wants the university
     *             lockup and a couple of utility links without the full
     *             official header. Matches
     *             php/resources/views/components/masthead.blade.php exactly, so
     *             this is one more path rendering the same markup rather than a
     *             fourth thing to keep in step.
     *
     *             One deliberate difference from Masthead.vue remains: Vue
     *             derives the search field id per instance where this and Blade
     *             hardcode `wsu-site-search`, because two mastheads on one Vue
     *             page must not collide. The search submit's class no longer
     *             differs: Vue rendered `wsu-btn--icon` against `--ghost` here
     *             until 2.0.6, a fork the contract could not see because the
     *             canonical native masthead carries no search, and Vue joined
     *             the two server paths with a test pinning the class.
     *
     * WHY NEITHER VARIANT IS WRAPPED IN A <header>: wsu_app_bar() is already a
     * <header>, and it sits directly below this on every public page, so a
     * second one here would give the page two banners where a page may only
     * have one. The official fragment is a div and carries no landmark of its
     * own, so its login and search regions sit outside every landmark, same as
     * the university footer's privacy and copyright links do below. That is the
     * one exclusion the accessibility suite's advisory pass carries by name for
     * exactly this dependency; see apps/a11y/tests/axe.spec.mjs. The native
     * variant carries role="region" instead, for the same reason
     * Masthead.vue's own comment gives: a wordmark linking home is not itself a
     * navigation menu, so without a landmark here it would be unreachable by
     * anyone navigating by region.
     *
     * @param  array<string, mixed>  $opts  variant, wordmark, links, search
     */
    function wsu_masthead(array $opts = []): string
    {
        $o = wsu_resolve($opts);

        if (($opts['variant'] ?? 'official') !== 'native') {
            return wsu_official_fragment('official-header.html', $o);
        }

        $links = array_values(array_filter((array) ($opts['links'] ?? [])));
        $search = (bool) ($opts['search'] ?? false);
        $wordmarkOverride = $opts['wordmark'] ?? null;
        $wordmark = is_string($wordmarkOverride) && $wordmarkOverride !== ''
            ? $wordmarkOverride
            : wsu_mark('wsu-wordmark-reverse.svg', $o);

        ob_start(); ?>
<div class="wsu-masthead" role="region" aria-label="University">
  <div class="wsu-masthead__inner">
    <a class="wsu-masthead__wordmark" href="<?= wsu_url((string) $o['university_url']) ?>">
      <img src="<?= wsu_e($wordmark) ?>" alt="Wayne State University" width="605" height="65">
    </a>

    <div class="wsu-masthead__utility">
<?php foreach ($links as $link) {
    $link = (array) $link; ?>
      <a class="wsu-masthead__link" href="<?= wsu_url($link['href'] ?? $link['url'] ?? null) ?>"><?php
    if (isset($link['icon'])) {
        echo wsu_icon((string) $link['icon']);
    }
    echo wsu_e($link['label'] ?? ''); ?></a>
<?php } ?>
<?php if ($search) {
    // Searches wayne.edu, deliberately not this application. One fixed
    // id is safe here: chrome.css and every example render one masthead
    // per page, unlike the tables and cards wsu_unique_id() protects,
    // which a page can legitimately repeat.
    $searchId = 'wsu-site-search'; ?>

      <form class="wsu-masthead__search" role="search" action="https://wayne.edu/search" method="get">
        <label class="wsu-sr-only" for="<?= wsu_e($searchId) ?>">Search wayne.edu</label>
        <input class="wsu-masthead__search-field" id="<?= wsu_e($searchId) ?>" name="q" type="search"
               placeholder="Search wayne.edu">
        <button class="wsu-btn wsu-btn--ghost" type="submit">
          <span class="wsu-sr-only">Search wayne.edu</span>
          <?= wsu_icon('search') ?>

        </button>
      </form>
<?php } ?>
    </div>
  </div>
</div>
<?php return (string) ob_get_clean();
    }

    /**
     * The full university footer, for publicly reachable applications.
     *
     * WHY this is paired with the masthead and not optional: 1.x had a switch to
     * overlay the official wayne.edu masthead, which was the right idea, but it
     * only ever did the header. Its "footer" was a Warrior Strong image and a
     * credit link back to the package. A public site with official branding at the top and nothing at
     * the bottom is missing the contact, accessibility and non-discrimination
     * information the university is expected to publish.
     *
     *   internal application  ->  wsu_app_bar()  + wsu_footer()
     *   publicly reachable    ->  wsu_masthead() + wsu_university_footer()
     *
     * Two variants, matching the masthead:
     *
     *   official  (default) the real wayne.edu footer, read from the official
     *             chrome build.
     *   native    the .wsu-university-footer layout in chrome.css, matching
     *             php/resources/views/components/university-footer.blade.php
     *             and UniversityFooter.vue.
     *
     * WHY THE <footer> WRAPPER ON THE OFFICIAL VARIANT: that fragment is a div
     * and carries no landmark of its own. Wrapping it here, outside the
     * fragment, gives the page its one contentinfo landmark without touching a
     * single attribute inside the dependency. The native variant is already a
     * <footer> itself, so nothing further wraps it.
     *
     * @param  array<string, mixed>  $opts  variant, address, columns, legal, copyright
     */
    function wsu_university_footer(array $opts = []): string
    {
        $o = wsu_resolve($opts);

        if (($opts['variant'] ?? 'official') !== 'native') {
            return '<footer>'.wsu_official_fragment('official-footer.html', $o).'</footer>';
        }

        $address = array_values(array_filter((array) ($opts['address'] ?? [])));
        $columns = array_values(array_filter((array) ($opts['columns'] ?? [])));
        $legal = array_values(array_filter((array) ($opts['legal'] ?? [])));
        $copyright = $opts['copyright'] ?? ('© '.date('Y').' Wayne State University');

        ob_start(); ?>
<footer class="wsu-university-footer">
  <div class="wsu-university-footer__inner">
    <div class="wsu-university-footer__top">
      <div>
        <a class="wsu-university-footer__mark" href="<?= wsu_url((string) $o['university_url']) ?>">
          <img src="<?= wsu_e(wsu_mark('wsu-wordmark-reverse.svg', $o)) ?>" alt="Wayne State University" width="605" height="65">
        </a>
<?php if ($address !== []) { ?>

        <address class="wsu-university-footer__address"><?php
            foreach ($address as $index => $line) {
                if ($index > 0) {
                    echo '<br>';
                }
                echo wsu_e($line);
            } ?></address>
<?php } ?>
      </div>
<?php foreach ($columns as $index => $column) {
    $column = (array) $column;
    $columnId = 'wsu-footer-'.wsu_slug((string) ($column['heading'] ?? ''), 'column-'.$index); ?>

      <div>
        <p class="wsu-university-footer__heading" id="<?= wsu_e($columnId) ?>"><?= wsu_e($column['heading'] ?? '') ?></p>
        <ul class="wsu-university-footer__list" aria-labelledby="<?= wsu_e($columnId) ?>">
<?php foreach ((array) ($column['links'] ?? []) as $link) {
    $link = (array) $link; ?>
          <li><a href="<?= wsu_url($link['href'] ?? $link['url'] ?? null) ?>"><?= wsu_e($link['label'] ?? '') ?></a></li>
<?php } ?>
        </ul>
      </div>
<?php } ?>
    </div>

    <div class="wsu-university-footer__bottom">
<?php if ($legal !== []) { ?>

      <ul class="wsu-university-footer__legal">
<?php foreach ($legal as $link) {
    $link = (array) $link; ?>
        <li><a href="<?= wsu_url($link['href'] ?? $link['url'] ?? null) ?>"><?= wsu_e($link['label'] ?? '') ?></a></li>
<?php } ?>
      </ul>
<?php } ?>

      <p class="wsu-university-footer__copyright"><?= wsu_e($copyright) ?></p>
    </div>
  </div>
</footer>
<?php return (string) ob_get_clean();
    }

    /*
    |------------------------------------------------------------------------------
    | Application search
    |------------------------------------------------------------------------------
    */

    /**
     * Search within the application: records, students, courses.
     *
     * This is NOT the wayne.edu site search in the official masthead. They do
     * different jobs, and on the public template both are on screen at once, which
     * is exactly why there are two variants:
     *
     *   inline      a permanent field. The internal template has no competing search
     *               box, so the application's own search can simply be there.
     *
     *   expandable  an icon that grows into a field when reached for. Used on the
     *               public template, where the masthead already carries a wayne.edu
     *               field: two identical-looking boxes side by side searching
     *               different things is a genuinely confusing thing to put in front
     *               of someone. The growth is what tells you the icon and the field
     *               are one control.
     *
     *   narrow      the copy inside the collapsed row below the medium breakpoint.
     *               No hotkey and no hint: they belong to the field in the bar, and
     *               two elements claiming the same shortcut is a lie to whichever
     *               one loses.
     *
     * The keyboard hint is aria-hidden and the shortcut is announced through the
     * input's own description instead. A <kbd> read aloud is just loose letters.
     *
     * @param  array<string, mixed>  $opts
     */
    function wsu_app_search(array $opts = []): string
    {
        $o = wsu_resolve($opts);

        $variant = (string) ($opts['variant'] ?? (($o['template'] ?? 'internal') === 'public' ? 'expandable' : 'inline'));
        $expandable = $variant === 'expandable';
        $narrow = $variant === 'narrow';

        $id = (string) ($opts['id'] ?? $o['search_id']);
        $label = (string) $o['search_label'];
        $hotkey = ! $narrow && (bool) $o['search_hotkey'];

        // The description is only wired up when there is something to describe. An
        // aria-describedby pointing at an element that does not exist is worse than
        // none at all: the field simply has no description and nothing says so.
        $hint = $hotkey
            ? ($o['search_hint'] ?? 'Press Command or Control plus K to search')
            : null;
        $hintId = $hint === null ? null : $id.'-hint';

        $out = '';

        // Outside the form for the inline variants, matching the static templates;
        // inside it for the expandable one, where the trigger comes first.
        if (! $expandable) {
            $out .= '<label class="wsu-sr-only" for="'.wsu_e($id).'">'.wsu_e($label)."</label>\n";
        }

        // action goes through wsu_url_attr(), not the wsu_attrs() array below:
        // wsu_url() has already escaped it, and wsu_attrs() would escape it a
        // second time, turning every "&" in a query string into "&amp;amp;".
        $action = $o['search_action'] !== null ? wsu_url_attr('action', (string) $o['search_action']) : '';

        $out .= '<form class="'.wsu_e(wsu_classes([
            'wsu-app-bar__search' => true,
            'wsu-app-bar__search--expandable' => $expandable,
        ])).'" role="search"'.$action.wsu_attrs([
            'method' => (string) $o['search_method'],
            'data-wsu-search-expand' => $expandable,
        ]).'>';

        if ($expandable) {
            // The trigger carries the accessible name while collapsed, so the control
            // is reachable and announced before the field exists.
            $out .= '<button class="wsu-app-bar__search-trigger" type="button">'
                .'<span class="wsu-sr-only">'.wsu_e($label).'</span>'
                .wsu_icon('search')
                .'</button>'
                .'<label class="wsu-sr-only" for="'.wsu_e($id).'">'.wsu_e($label).'</label>';
        } else {
            $out .= wsu_icon('search');
        }

        $out .= '<input class="wsu-app-bar__search-field"'.wsu_attrs([
            'id' => $id,
            'name' => (string) $o['search_name'],
            'type' => 'search',
            'value' => $o['search_value'],
            'placeholder' => (string) $o['search_placeholder'],
            'aria-describedby' => $hintId,
            'data-wsu-search-hotkey' => $hotkey,
        ]).'>';

        if ($hintId !== null) {
            $out .= '<span class="wsu-sr-only" id="'.wsu_e($hintId).'">'.wsu_e($hint).'</span>';
        }

        if ($hotkey && ! $expandable) {
            $out .= '<kbd class="wsu-app-bar__search-hint" aria-hidden="true">&#8984;K</kbd>';
        }

        return $out.'</form>';
    }

    /*
    |------------------------------------------------------------------------------
    | The application bar
    |------------------------------------------------------------------------------
    */

    /**
     * The application bar.
     *
     * ONE BAR, NOT THREE.
     *
     * A public site stacks the university masthead above the site's own navigation
     * because the university's identity is the point. An internal tool is not a
     * marketing surface: a full masthead, a wayne.edu search box and an application
     * bar together spend roughly 140px of vertical space and a good deal of
     * attention before the user reaches anything they came for, and a dashboard has
     * neither to spare. So on the internal template the two collapse into one bar.
     * The shield establishes Wayne State, the application name establishes the tool,
     * and the rest of the bar belongs to the tool.
     *
     * On the public template the official masthead sits above this bar, so the
     * shield and divider are dropped (they would be the second and third WSU marks
     * on the page) and the application's own search becomes an expanding field.
     *
     * The markup below is laid out to read like apps/examples/static-html/index.html
     * so the two can be compared by eye as well as by the contract test.
     *
     * @param  array<string, mixed>  $opts
     */
    function wsu_app_bar(array $opts = []): string
    {
        $o = wsu_resolve($opts);

        $public = ($o['template'] ?? 'internal') === 'public';
        // Cast before comparing, the same way wsu_sidebar() decides whether it
        // has anything to render. `'sidebar' => null` is `=== []` neither
        // before nor after casting is skipped, so without the cast this
        // toggle rendered for a drawer wsu_sidebar() never draws.
        $sidebarId = (array) $o['sidebar'] === [] ? null : (string) $o['sidebar_id'];
        $searchId = (string) $o['search_id'];
        $route = is_string($o['route'] ?? null) ? $o['route'] : null;

        ob_start(); ?>
<header class="<?= wsu_e(wsu_classes(['wsu-app-bar' => true, 'wsu-app-bar--compact' => ! $public])) ?>">
    <div class="wsu-app-bar__inner">
<?php if ($sidebarId !== null) { ?>

      <button class="wsu-btn wsu-btn--icon wsu-app-bar__toggle wsu-app-bar__toggle--nav"
              type="button" data-wsu-drawer-toggle="<?= wsu_e($sidebarId) ?>">
        <span class="wsu-sr-only">Open navigation menu</span>
        <?= wsu_icon('menu') ?>

      </button>
<?php } ?>
<?php if (! $public) { ?>

<?php /* Links to the university, not to the application. The brand next to it is the application's own home. */ ?>
      <a class="wsu-app-bar__mark" href="<?= wsu_url((string) $o['university_url']) ?>">
        <img src="<?= wsu_e(wsu_mark('wsu-shield.svg', $o)) ?>" alt="Wayne State University" width="72" height="65">
      </a>
      <span class="wsu-app-bar__divider" aria-hidden="true"></span>
<?php } ?>

      <a class="wsu-app-bar__brand" href="<?= wsu_url((string) $o['home']) ?>"><?= wsu_e($o['app_name']) ?></a>
<?php if (! empty($o['nav'])) { ?>

      <nav class="wsu-app-bar__nav" aria-label="Primary">
<?php foreach ((array) $o['nav'] as $item) {
    $item = (array) $item; ?>
        <a class="wsu-app-bar__item" href="<?= wsu_url($item['url'] ?? null) ?>"<?= wsu_attrs(['aria-current' => wsu_current($item, $route)]) ?>><?php
    // wsu-app-bar__item-icon sizes the glyph to its label and sets its resting
    // strength. AppBar.vue and <x-wsu::app-bar> add the same class, and
    // scripts/extract-contract.mjs fails if any of the three stops.
    if (isset($item['icon'])) {
        echo wsu_icon((string) $item['icon'], ['class' => 'wsu-app-bar__item-icon']);
    }
    echo wsu_e($item['label'] ?? ''); ?></a>
<?php } ?>
      </nav>
<?php } ?>

<?php /* The trailing controls, grouped rather than left as loose siblings of
             a spacer. A spacer only pushes whatever shares its own line, so
             once the bar wrapped, some of these could land on the spacer's
             line and the rest would wrap away from it with nothing pushing
             them. Grouped, this cluster wraps or does not as one thing,
             always flush with the trailing edge; see the comment on
             .wsu-app-bar__end in chrome.css. */ ?>
      <div class="wsu-app-bar__end">
<?php if ($o['search']) { ?>

        <?= wsu_app_search(['variant' => $public ? 'expandable' : 'inline', 'id' => $searchId] + $opts) ?>
<?php if (! $public) { ?>

<?php /* Below the medium breakpoint the field would crowd out the application name, so it collapses to a button revealing the full-width row beneath the bar. */ ?>
        <button class="wsu-btn wsu-btn--icon wsu-app-bar__toggle wsu-app-bar__search-toggle"
                type="button" data-wsu-search-toggle="<?= wsu_e($searchId) ?>-row">
          <span class="wsu-sr-only"><?= wsu_e($o['search_label']) ?></span>
          <?= wsu_icon('search') ?>

        </button>
<?php }
        } ?>
<?php if ($o['theme_toggle']) { ?>

<?php /* theme.js keeps aria-pressed and the accessible name in step once it
               runs; the sr-only span is what names the control before it does,
               and on the rare page where the module never loads at all. */ ?>
        <button class="wsu-btn wsu-btn--icon wsu-app-bar__toggle" type="button" data-wsu-theme-toggle>
          <span class="wsu-sr-only">Switch between light and dark theme</span>
          <?= wsu_icon('moon', ['data-wsu-theme-icon' => 'light']) ?>

          <?= wsu_icon('sun', ['data-wsu-theme-icon' => 'dark', 'hidden' => true]) ?>

        </button>
<?php } ?>
<?php if (is_string($o['user']) && $o['user'] !== '') { ?>

        <span class="wsu-app-bar__user">
          <?= wsu_icon('user') ?>

          <span><?= wsu_e($o['user']) ?></span>
        </span>
<?php } ?>
      </div>
    </div>
<?php if ($o['search'] && ! $public) { ?>

<?php /* Revealed by the search toggle below the medium breakpoint. `hidden`
             rather than shifted off-screen, so the input inside is genuinely out
             of the tab order while collapsed (2.4.3). */ ?>
    <div class="wsu-app-bar__search-row" id="<?= wsu_e($searchId) ?>-row" hidden>
      <?= wsu_app_search(['variant' => 'narrow', 'id' => $searchId.'-narrow'] + $opts) ?>
    </div>
<?php } ?>
</header>
<?php return (string) ob_get_clean();
    }

    /*
    |------------------------------------------------------------------------------
    | The sidebar
    |------------------------------------------------------------------------------
    */

    /**
     * The section navigation column, which becomes an overlay drawer below the
     * medium breakpoint.
     *
     * Accepts either shape, because both read naturally at the call site:
     *
     *   flat    [['label' => 'My schedule', 'url' => '/schedule', 'icon' => 'calendar'], …]
     *   groups  [['heading' => 'Registration', 'items' => [ … ]], …]
     *
     * WHY `hidden` on the <nav> even though it is visible on a desktop: below 48rem
     * the sidebar is a closed drawer, and chrome.css re-shows it at wider widths.
     * Hiding it with the attribute rather than a transform means its links are
     * genuinely absent from the tab order while closed. Moving focus into an
     * off-screen menu is a WCAG 2.4.3 failure that transform-based drawers make
     * very easy to ship.
     *
     * Each <ul> is associated with its heading through aria-labelledby, so a screen
     * reader announcing "list, 3 items" also says which section the list belongs to.
     * 1.x rendered the heading as a plain <li> inside the list, which made the
     * heading itself sound like a menu item.
     *
     * WHY THE 'nav' OPTION IS REPEATED HERE: wsu_app_bar()'s own
     * `.wsu-app-bar__nav` is `display: none` below the medium breakpoint, and
     * this drawer is the only place left on the page to reach it at that
     * width. Reading the same `nav` option app_bar reads means the two lists
     * cannot fall out of step. chrome.css hides this copy again once the
     * sidebar docks, where wsu_app_bar()'s own copy is showing again.
     *
     * @param  array<string, mixed>  $opts
     */
    function wsu_sidebar(array $opts = []): string
    {
        $o = wsu_resolve($opts);

        $items = (array) $o['sidebar'];

        if ($items === []) {
            return '';
        }

        // Only rendered inside a sidebar that already exists: wsu_app_bar()'s
        // own toggle is gated on `sidebar`, not on `nav`, so a `nav` with no
        // `sidebar` items has no drawer to put this in either, exactly as
        // wsu_app_bar() has no toggle to open one.
        $nav = array_values(array_filter((array) $o['nav']));
        $id = (string) $o['sidebar_id'];
        $route = is_string($o['route'] ?? null) ? $o['route'] : null;

        // A group is anything carrying a heading. An item with children is a link
        // that happens to have a sublist, which is a different thing.
        $grouped = false;

        foreach ($items as $item) {
            if (is_array($item) && ($item['heading'] ?? '') !== '') {
                $grouped = true;
                break;
            }
        }

        ob_start(); ?>
<div class="wsu-drawer-backdrop" data-wsu-drawer-backdrop="<?= wsu_e($id) ?>" hidden></div>

<nav class="wsu-sidebar" id="<?= wsu_e($id) ?>" aria-label="<?= wsu_e($o['sidebar_label']) ?>" hidden tabindex="-1">
  <div class="wsu-sidebar__inner">
<?php /* Hidden at desktop widths by chrome.css: docked, so nothing to close. */ ?>
    <button class="wsu-btn wsu-btn--icon wsu-btn--ghost wsu-sidebar__close" type="button" data-wsu-drawer-close>
      <span class="wsu-sr-only">Close navigation menu</span>
      <?= wsu_icon('x') ?>

    </button>
<?php if ($nav !== []) { ?>

    <div class="wsu-sidebar__primary-nav">
      <ul class="wsu-sidebar__list" aria-label="<?= wsu_e($o['sidebar_nav_label']) ?>">
<?= wsu_sidebar_items($nav, $route) ?>
      </ul>
    </div>
<?php } ?>
<?php if ($grouped) {
    foreach ($items as $index => $group) {
        $group = (array) $group;
        $heading = (string) ($group['heading'] ?? '');
        $headingId = 'nav-'.wsu_slug($heading, 'group-'.$index); ?>

    <div>
<?php if ($heading !== '') { ?>
      <p class="wsu-sidebar__heading" id="<?= wsu_e($headingId) ?>"><?= wsu_e($heading) ?></p>
<?php } ?>
      <ul class="wsu-sidebar__list"<?= wsu_attrs(['aria-labelledby' => $heading === '' ? null : $headingId]) ?>>
<?= wsu_sidebar_items((array) ($group['items'] ?? []), $route) ?>
      </ul>
    </div>
<?php }
    } else { ?>

      <ul class="wsu-sidebar__list">
<?= wsu_sidebar_items($items, $route) ?>
      </ul>
<?php } ?>
  </div>
</nav>
<?php return (string) ob_get_clean();
    }

    /**
     * The <li> elements inside a sidebar list.
     *
     * Extracted so the grouped and flat branches render an item exactly the same way
     * rather than through two copies that slowly diverge. One level of nesting is
     * supported and no more: a sidebar deep enough to need a third level is a
     * sidebar that needs rethinking, and the CSS only styles one level of sublist.
     *
     * @param  array<int, array<string, mixed>>  $items
     */
    function wsu_sidebar_items(array $items, ?string $route, int $level = 0): string
    {
        $out = '';

        foreach ($items as $item) {
            $item = (array) $item;
            $children = (array) ($item['items'] ?? []);

            $out .= '        <li><a class="wsu-sidebar__link" href="'.wsu_url($item['url'] ?? null).'"'
                .wsu_attrs(['aria-current' => wsu_current($item, $route)]).'>';

            if (isset($item['icon'])) {
                $out .= "\n          ".wsu_icon((string) $item['icon'])."\n          ";
            }

            $out .= wsu_e($item['label'] ?? '').'</a>';

            if ($children !== [] && $level === 0) {
                $out .= "\n          <ul class=\"wsu-sidebar__sublist\">\n"
                    .wsu_sidebar_items($children, $route, 1)
                    ."          </ul>\n        ";
            }

            $out .= "</li>\n";
        }

        return $out;
    }

    /*
    |------------------------------------------------------------------------------
    | Breadcrumbs and the page header
    |------------------------------------------------------------------------------
    */

    /**
     * The breadcrumb trail.
     *
     * WHY the separator is an aria-hidden <svg> inside the <li>: 1.x rendered
     * separators as literal text in the list, so a screen reader read "Home, slash,
     * Registration, slash, Select courses". The list structure already conveys the
     * hierarchy; the chevron is decoration and is marked as such.
     *
     * WHY the last item is not a link: it points at the page you are already on. A
     * link to here is a link that does nothing, and WCAG 2.4.8 is satisfied by
     * marking position, not by offering a no-op.
     *
     * @param  array<int, array<string, mixed>>|null  $crumbs
     */
    function wsu_breadcrumbs(?array $crumbs = null, string $label = 'Breadcrumb'): string
    {
        $crumbs = array_values(array_filter(
            (array) ($crumbs ?? wsu_option('breadcrumbs', [])),
            static fn ($crumb): bool => is_array($crumb) && ($crumb['label'] ?? '') !== ''
        ));

        if ($crumbs === []) {
            return '';
        }

        $last = count($crumbs) - 1;

        ob_start(); ?>
<nav class="wsu-breadcrumbs" aria-label="<?= wsu_e($label) ?>">
  <ol class="wsu-breadcrumbs__list">
<?php foreach ($crumbs as $index => $crumb) {
    $isLast = $index === $last;
    $current = $isLast || ! empty($crumb['current']);
    $url = $crumb['url'] ?? null; ?>
    <li class="wsu-breadcrumbs__item">
<?php if ($url === null || $current) { ?>
      <span<?= wsu_attrs(['aria-current' => $current ? 'page' : null]) ?>><?= wsu_e($crumb['label']) ?></span>
<?php } else { ?>
      <a class="wsu-breadcrumbs__link" href="<?= wsu_url((string) $url) ?>"><?= wsu_e($crumb['label']) ?></a>
<?php } ?>
<?php if (! $isLast) { ?>
      <?= wsu_icon('chevron-right', ['class' => 'wsu-breadcrumbs__separator']) ?>

<?php } ?>
    </li>
<?php } ?>
  </ol>
</nav>
<?php return (string) ob_get_clean();
    }

    /**
     * The page's <h1> block.
     *
     * Defaults to the heading the breadcrumb trail already implies, so the last
     * crumb and the heading cannot say different things.
     *
     * WHY exactly one <h1>: the shell renders no heading of its own, so this is the
     * page's only level-one heading. 1.x put the application name in an <h1> in the
     * header and the page title in another, which gave every page two competing
     * document outlines.
     *
     * @param  array<string, mixed>  $opts
     */
    function wsu_page_header(array $opts = []): string
    {
        $o = wsu_resolve($opts);

        $title = $o['heading'] ?? wsu_implied_heading($o);
        $subtitle = $o['subheading'] ?? null;
        $actions = $o['actions_html'] ?? null;

        if (($title === null || $title === '') && ($actions === null || $actions === '')) {
            return '';
        }

        $level = max(1, min(6, (int) ($opts['level'] ?? 1)));

        ob_start(); ?>
<div class="wsu-page-header">
  <div>
<?php /* Actions with no heading are a real combination: a toolbar above a
             list that carries its own heading elsewhere on the page. Guarding
             the <h1> rather than only the block above meant that shape used to
             render an empty one instead of none at all, so the page's one
             level-one heading said nothing. */
if ($title !== null && $title !== '') { ?>
    <h<?= $level ?> class="wsu-page-header__title"><?= wsu_e($title) ?></h<?= $level ?>>
<?php } ?>
<?php if ($subtitle !== null && $subtitle !== '') { ?>
    <p class="wsu-page-header__subtitle"><?= wsu_e($subtitle) ?></p>
<?php } ?>
  </div>
<?php if ($actions !== null && $actions !== '') { ?>
  <div class="wsu-page-header__actions"><?= $actions ?></div>
<?php } ?>
</div>
<?php return (string) ob_get_clean();
    }

    /**
     * The heading the breadcrumb trail implies: the label of its last crumb.
     *
     * @param  array<string, mixed>  $opts
     */
    function wsu_implied_heading(array $opts): ?string
    {
        $crumbs = array_values((array) ($opts['breadcrumbs'] ?? []));
        $last = end($crumbs);

        return is_array($last) && ($last['label'] ?? '') !== '' ? (string) $last['label'] : null;
    }

    /*
    |------------------------------------------------------------------------------
    | The application footer
    |------------------------------------------------------------------------------
    */

    /**
     * The compact application footer, used by the internal template.
     *
     * Accessibility and privacy are in the default link set because the university
     * is obliged to publish them, and an application that quietly drops them is a
     * compliance problem rather than a design decision. Add to `footer_links`;
     * there is no good reason to remove those two.
     *
     * @param  array<string, mixed>  $opts
     */
    function wsu_footer(array $opts = []): string
    {
        $o = wsu_resolve($opts);

        $links = array_values(array_filter((array) $o['footer_links']));
        $copyright = $o['copyright'] ?? '© '.date('Y').' Wayne State University';
        $mark = $o['footer_mark'];
        $markAlt = (string) ($o['footer_mark_alt'] ?? 'Warrior Strong');

        ob_start(); ?>
<footer class="wsu-footer">
  <div class="wsu-footer__inner">
<?php
/* true (the default): the themed Warrior Strong mark, masked in CSS so it
   takes the theme colour instead of being a fixed-colour image that goes
   dark-on-dark. The accessible name lives on the element, which is why this
   is a div with role="img" rather than an <img> with an alt, matching
   Footer.vue's default and apps/examples/static-html.

   false: no mark at all.

   A string: a unit's own lockup. THE DEFECT this closes: this only ever
   checked truthiness, so a caller who passed the URL that works on
   Footer.vue got the themed default silently instead. There is no fixed
   pair of theme-aware files to key a background image off for an arbitrary
   URL, so a real <img> with its own alt renders instead, and role/
   aria-label move off the div, which is no longer standing in for an image
   with no alt text of its own. */
if ($mark !== false) {
    if (is_string($mark) && $mark !== '') { ?>
    <div class="wsu-footer__mark">
      <img src="<?= wsu_e($mark) ?>" alt="<?= wsu_e($markAlt) ?>">
    </div>
<?php } else { ?>
    <div class="wsu-footer__mark" role="img" aria-label="<?= wsu_e($markAlt) ?>"></div>
<?php }
} ?>
<?php if ($links !== []) { ?>
    <ul class="wsu-footer__links">
<?php foreach ($links as $link) {
    $link = (array) $link; ?>
      <li><a href="<?= wsu_url($link['url'] ?? null) ?>"><?= wsu_e($link['label'] ?? '') ?></a></li>
<?php } ?>
    </ul>
<?php } ?>
    <p class="wsu-footer__meta"><?= wsu_e($copyright) ?></p>
  </div>
</footer>
<?php return (string) ob_get_clean();
    }

    /*
    |------------------------------------------------------------------------------
    | The shell
    |------------------------------------------------------------------------------
    */

    /**
     * Open the document: <html> down to the first line of page content.
     *
     * WHY the shell owns the whole document rather than being a layout the
     * application writes: the <head> is where most of the accessibility and
     * performance decisions live: the pre-paint theme script, the viewport meta
     * that must not disable zoom, the stylesheet order. Every one of those was
     * something a 1.x consumer had to copy into its own layout and keep in step with
     * the package, and none of them did. Owning the document means an application
     * upgrades its chrome by dropping in a new wayne-ui.php.
     *
     * THE TEMPLATE FLIP
     *
     *   internal (default)  compact bar carrying the shield, then the app's own
     *                       navigation, then the compact footer. For tools behind
     *                       AccessID.
     *
     *   public              the official wayne.edu masthead above the app's bar, and
     *                       the official university footer below. For anything the
     *                       public can reach.
     *
     * One option selects the chrome, the stylesheet bundle and the favicon together,
     * so those three cannot be set inconsistently.
     *
     * @param  array<string, mixed>  $opts
     */
    function wsu_shell_start(array $opts = []): string
    {
        // Persisted, not per-call: wsu_shell_end() and every component the page
        // renders in between must see the same options.
        $o = wsu_options($opts);

        $public = ($o['template'] ?? 'internal') === 'public';
        $heading = $o['heading'] ?? wsu_implied_heading($o);

        $title = $o['title'] ?? (
            $heading !== null && $heading !== ''
                ? $heading.$o['title_separator'].$o['app_name']
                : (string) $o['app_name']
        );

        // Always emitted, not only when 'assets_icons' is overridden. It is the
        // same wsu_sprite_url() call wsu_icon_href() uses for every <use href>
        // on the page, so the two can never disagree about where the sprite
        // is. Leaving it off in the common case would mean wayne-ui-theme.js
        // still had to guess (a sibling of its own script URL), which happens
        // to match today and stops matching the day someone points
        // 'assets_icons' at a CDN without knowing this attribute exists.
        $spriteUrl = wsu_sprite_url($o);

        ob_start(); ?>
<!doctype html>
<html lang="<?= wsu_e($o['lang']) ?>" data-wsu-sprite="<?= wsu_e($spriteUrl) ?>">
<head>
<meta charset="utf-8">
<?php /* No maximum-scale and no user-scalable=no: disabling zoom fails WCAG 1.4.4
         and is the single most common accessibility defect in a mobile layout. */ ?>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= wsu_e($title) ?></title>
<?php if (($o['description'] ?? null) !== null && $o['description'] !== '') { ?>
<meta name="description" content="<?= wsu_e($o['description']) ?>">
<?php } ?>

<link rel="icon" href="<?= wsu_e(wsu_favicon($o)) ?>">
<link rel="stylesheet" href="<?= wsu_e(wsu_stylesheet($o)) ?>">

<?= wsu_theme_script($o['csp_nonce'] ?? null) ?>
<script type="module" src="<?= wsu_e(wsu_asset_key('assets_theme_js', 'wayne-ui-theme.js', $o)) ?>"></script>
<?= $o['head_html'] ?? '' ?>
</head>

<body>

<?php if ($o['skip_link']) { ?>
<?= wsu_skip_link((string) $o['main']) ?>

<?php } ?>
<div class="<?= wsu_e(wsu_classes([
    'wsu-shell' => true,
    'wsu-shell--sidebar' => ! empty($o['sidebar']),
])) ?>">
<?= ($ribbon = wsu_env_ribbon()) === '' ? '' : "\n".$ribbon."\n" ?>
<?= $public ? "\n".wsu_masthead()."\n" : '' ?>
<?= wsu_app_bar() ?>

  <div class="wsu-shell__body">
<?= wsu_sidebar() ?>
<?php /* tabindex="-1" so the skip link can actually move focus here. Without
             it the browser scrolls to <main> and leaves focus on <body>, so the
             next Tab goes back to the top of the page. The skip link appears to
             work for a sighted mouse user and does nothing for a keyboard one. */ ?>
    <main class="wsu-shell__main" id="<?= wsu_e($o['main']) ?>" tabindex="-1">
<?= wsu_breadcrumbs() ?>
<?= wsu_page_header() ?>
<?php return (string) ob_get_clean();
    }

    /**
     * Close the document: </main> down to </html>, with the footer the template
     * calls for.
     */
    function wsu_shell_end(): string
    {
        $o = wsu_options();
        $public = ($o['template'] ?? 'internal') === 'public';

        ob_start(); ?>
    </main>
  </div>
<?php if ($public) { ?>
<?= wsu_university_footer() ?>

<?php } elseif ($o['footer']) { ?>
<?= wsu_footer() ?>
<?php } ?>
</div>

</body>
</html>
<?php return (string) ob_get_clean();
    }

    /*
    |------------------------------------------------------------------------------
    | Content components
    |------------------------------------------------------------------------------
    */

    /**
     * A button.
     *
     * `href` turns it into a link, and that is the only thing that should: a control
     * that navigates is an <a> and a control that acts is a <button>, because that
     * is what decides whether Space activates it, whether it appears in a list of
     * links, and whether "open in new tab" means anything.
     *
     * WHY `disabled` on a link is not `disabled`: the `disabled` attribute means
     * nothing on an <a>, so an <a disabled href="…"> is still tabbable, still
     * clickable and still navigates, with nothing on screen to say otherwise. A
     * disabled link is not a native HTML control, so it does not get a native
     * HTML attribute; the href is removed instead, and aria-disabled says why
     * the control is there but inert. This matches
     * php/resources/views/components/button.blade.php, which reaches the same
     * conclusion for the same reason.
     *
     * @param  array<string, mixed>  $opts
     */
    function wsu_button(array $opts = []): string
    {
        $variant = (string) ($opts['variant'] ?? 'primary');
        $allowed = ['primary', 'accent', 'outline', 'ghost', 'danger', 'icon'];

        $class = wsu_classes([
            'wsu-btn' => true,
            'wsu-btn--'.$variant => in_array($variant, $allowed, true),
            'wsu-btn--sm' => ($opts['size'] ?? null) === 'sm',
            (string) ($opts['class'] ?? '') => ($opts['class'] ?? '') !== '',
        ]);

        $label = $opts['label_html'] ?? wsu_e($opts['label'] ?? '');
        $icon = isset($opts['icon']) ? wsu_icon((string) $opts['icon']).' ' : '';

        // An icon-only button has no text to be its accessible name, so one is
        // required rather than optional. An unlabelled icon button is the single
        // most common way a toolbar becomes unusable with a screen reader.
        $srOnly = isset($opts['sr_label'])
            ? '<span class="wsu-sr-only">'.wsu_e($opts['sr_label']).'</span>'
            : '';

        $href = $opts['href'] ?? null;
        $disabled = (bool) ($opts['disabled'] ?? false);
        $tag = $href === null ? 'button' : 'a';
        $disabledLink = $tag === 'a' && $disabled;

        $attributes = wsu_attrs(($opts['attrs'] ?? []) + [
            'type' => $tag === 'button' ? (string) ($opts['type'] ?? 'button') : null,
            // Real, browser-enforced disablement on a <button>. Meaningless on
            // an <a>, so never emitted there; aria-disabled below carries the
            // same fact for a link instead.
            'disabled' => $tag === 'button' ? $disabled : false,
            'aria-disabled' => $disabledLink ? 'true' : null,
            'aria-current' => $opts['aria_current'] ?? null,
        ]);

        // Dropping the href is what makes a disabled link actually inert: the
        // attribute is the only reason the element is reachable and clickable
        // at all. Built separately from $attributes because wsu_url() has
        // already escaped it and wsu_attrs() would escape it again.
        $hrefAttr = ($tag === 'a' && ! $disabledLink) ? wsu_url_attr('href', (string) $href) : '';

        return '<'.$tag.' class="'.wsu_e($class).'"'.$hrefAttr.$attributes.'>'.$srOnly.$icon.$label.'</'.$tag.'>';
    }

    /**
     * A status message.
     *
     * WHY every variant carries an icon and a title: status conveyed only by a green
     * or red background is invisible to anyone who cannot distinguish the hues (WCAG
     * 1.4.1). The icon differs per variant and the title says the same thing in
     * words, so the meaning survives without colour.
     *
     * WHY role="status" by default and not role="alert": an alert interrupts
     * whatever the screen reader is currently saying. That is right for "your
     * session expires in one minute" and wrong for the four notices a dashboard
     * renders on load. Pass `assertive` for the rare case that earns it.
     *
     * @param  array<string, mixed>  $opts
     */
    function wsu_alert(array $opts = []): string
    {
        $icons = [
            'info' => 'info',
            'success' => 'circle-check',
            'warning' => 'triangle-alert',
            'danger' => 'circle-alert',
        ];

        $variant = (string) ($opts['variant'] ?? 'info');
        $variant = array_key_exists($variant, $icons) ? $variant : 'info';

        $title = $opts['title'] ?? null;
        $body = $opts['body_html'] ?? (isset($opts['body']) ? '<p>'.wsu_e($opts['body']).'</p>' : '');

        ob_start(); ?>
<div class="wsu-alert wsu-alert--<?= wsu_e($variant) ?>" role="<?= empty($opts['assertive']) ? 'status' : 'alert' ?>">
  <?= wsu_icon((string) ($opts['icon'] ?? $icons[$variant])) ?>

  <div class="wsu-alert__body">
<?php if ($title !== null && $title !== '') { ?>
    <p class="wsu-alert__title"><?= wsu_e($title) ?></p>
<?php } ?>
    <?= $body ?>
  </div>
</div>
<?php return (string) ob_get_clean();
    }

    /**
     * One notification, meant to sit inside wsu_toasts_start()/wsu_toasts_end().
     *
     * Same division of labour as wsu_alert(): `role` follows severity, `danger`
     * interrupts and everything else waits its turn (WCAG 4.1.3). The dismiss
     * button is a real button with a name, not an X glyph alone (4.1.2).
     * Matching packages/vue/src/components/Toast.vue and
     * php/resources/views/components/toast.blade.php.
     *
     * WHAT THIS DOES NOT DO YET: Vue's <Toasts> pairs this markup with a queue,
     * a setTimeout per toast, and pause on hover and focus, all living in
     * packages/vue/src/composables/toasts.js. None of that is in the shared
     * runtime this path already loads (packages/css/src/theme.js has no toast
     * queue, timer or pause-on-hover-or-focus logic bound to a data-wsu-*
     * attribute, the way the drawer and the countdown do). Until it is, the
     * dismiss button rendered here has no script wired to it and nothing
     * auto-dismisses: a caller who wants either has to write it, the same gap
     * wsu_dialog_start() already documents for opening a <dialog>. See
     * qa/parity/toast-skeleton.md.
     *
     * @param  array<string, mixed>  $opts  variant, title, message, message_html, dismiss_label
     */
    function wsu_toast(array $opts = []): string
    {
        $icons = [
            'info' => 'info',
            'success' => 'circle-check',
            'warning' => 'triangle-alert',
            'danger' => 'circle-alert',
        ];

        $words = [
            'info' => 'Information',
            'success' => 'Success',
            'warning' => 'Warning',
            'danger' => 'Error',
        ];

        $variant = (string) ($opts['variant'] ?? 'info');
        $variant = array_key_exists($variant, $icons) ? $variant : 'info';

        $title = $opts['title'] ?? null;
        $message = $opts['message_html'] ?? (isset($opts['message']) ? wsu_e($opts['message']) : '');
        $dismissLabel = (string) ($opts['dismiss_label'] ?? 'Dismiss notification');

        ob_start(); ?>
<div class="wsu-toast wsu-alert--<?= wsu_e($variant) ?>" role="<?= $variant === 'danger' ? 'alert' : 'status' ?>">
  <?= wsu_icon($icons[$variant]) ?>

  <div class="wsu-alert__body">
    <span class="wsu-sr-only"><?= wsu_e($words[$variant]) ?>:</span>
<?php if ($title !== null && $title !== '') { ?>
    <p class="wsu-alert__title"><?= wsu_e($title) ?></p>
<?php } ?>
    <?= $message ?>

  </div>
  <button class="wsu-btn wsu-btn--icon wsu-btn--ghost wsu-btn--sm" type="button">
    <span class="wsu-sr-only"><?= wsu_e($dismissLabel) ?></span>
    <?= wsu_icon('x') ?>

  </button>
</div>
<?php return (string) ob_get_clean();
    }

    /**
     * Open the toast region. Put one on a page, near the end of the layout,
     * with wsu_toast() calls inside.
     *
     * A named landmark rather than an anonymous stack, so a screen reader user
     * who hears a notification can navigate back to it, and so anyone who
     * missed one can find the region at all. Matching
     * php/resources/views/components/toasts.blade.php.
     *
     * @param  array<string, mixed>  $opts  label
     */
    function wsu_toasts_start(array $opts = []): string
    {
        $label = (string) ($opts['label'] ?? 'Notifications');

        return '<div class="wsu-toasts" role="region" aria-label="'.wsu_e($label)."\">\n";
    }

    /** Close a region opened with wsu_toasts_start(). */
    function wsu_toasts_end(): string
    {
        return "</div>\n";
    }

    /**
     * A small status pill.
     *
     * A badge is nearly always the only thing in its table cell, and its colour is
     * nearly always the only thing distinguishing "Open" from "Closed". The text
     * inside is therefore not optional. A badge with no label is a coloured dot,
     * which is information by colour alone (WCAG 1.4.1).
     *
     * `sr_label` adds the context a sighted reader gets from the column header but a
     * screen reader user, hearing the cell alone, does not.
     */
    function wsu_badge(string $label, array $opts = []): string
    {
        $variant = (string) ($opts['variant'] ?? 'neutral');
        $allowed = ['neutral', 'brand', 'accent', 'success', 'danger'];

        $class = 'wsu-badge wsu-badge--'.(in_array($variant, $allowed, true) ? $variant : 'neutral');

        $out = '<span class="'.wsu_e($class).'">';

        if (isset($opts['icon'])) {
            $out .= wsu_icon((string) $opts['icon']);
        }

        if (isset($opts['sr_label'])) {
            $out .= '<span class="wsu-sr-only">'.wsu_e($opts['sr_label']).'</span> ';
        }

        return $out.wsu_e($label).'</span>';
    }

    /**
     * A coloured dot with a text label beside it.
     *
     * The same division of labour as wsu_badge(): the word is the status, the
     * colour only reinforces it (1.4.1). The dot is generated markup rather
     * than a caller-supplied one, so there is no way to call this with no
     * label beside it.
     */
    function wsu_status_dot(string $label, array $opts = []): string
    {
        $variant = (string) ($opts['variant'] ?? 'neutral');
        $allowed = ['neutral', 'brand', 'accent', 'success', 'danger'];

        $class = 'wsu-status-dot wsu-status-dot--'.(in_array($variant, $allowed, true) ? $variant : 'neutral');

        return '<span class="'.wsu_e($class).'">'
            .'<span class="wsu-status-dot__dot" aria-hidden="true"></span>'
            .wsu_e($label).'</span>';
    }

    /**
     * A literal key or shortcut.
     *
     * `<kbd>` already carries the right semantics on its own, so this exists
     * only to give it the key-cap look every consumer path shares.
     */
    function wsu_kbd(string $label): string
    {
        return '<kbd class="wsu-kbd">'.wsu_e($label).'</kbd>';
    }

    /**
     * A single figure with its label.
     *
     * Label first in the DOM, value second, so a screen reader reads "Credits
     * enrolled, 12" rather than "12" followed by a number's worth of guessing. The
     * visual order is the same; the CSS does not reverse them, because a reading
     * order that disagrees with the visual order is a WCAG 1.3.2 failure.
     */
    function wsu_stat(string $label, string|int|float $value, array $opts = []): string
    {
        $out = '<div class="wsu-stat">'
            .'<span class="wsu-stat__label">'.wsu_e($label).'</span>'
            .'<span class="wsu-stat__value">'.wsu_e($value).'</span>';

        if (isset($opts['hint'])) {
            $out .= '<span class="wsu-field__hint">'.wsu_e($opts['hint']).'</span>';
        }

        return $out.'</div>';
    }

    /**
     * A rule between blocks of content, with an optional label.
     *
     * `role="separator"` rather than `<hr>`: `<hr>` cannot contain the label,
     * so a divider reading "OR" between two sign-in paths would have to paint
     * the word as a pseudo-element, which puts it in front of sighted users
     * and nowhere in the accessibility tree. The label is real content.
     *
     * @param  array<string, mixed>  $opts
     */
    function wsu_divider(string $label = '', array $opts = []): string
    {
        $vertical = (bool) ($opts['vertical'] ?? false);
        $class = 'wsu-divider'.($vertical ? ' wsu-divider--vertical' : '');
        $orientation = $vertical ? ' aria-orientation="vertical"' : '';

        return '<div class="'.wsu_e($class).'" role="separator"'.$orientation.'>'.wsu_e($label).'</div>';
    }

    /**
     * A determinate progress bar.
     *
     * `<progress>` already tells assistive technology its role and current
     * value; what it cannot supply on its own is what the number means, so
     * `$label` is required and its absence throws rather than rendering an
     * unnamed bar (WCAG 4.1.2).
     *
     * Omit `value` for an indeterminate bar, for a wait whose length nobody
     * knows yet.
     *
     * @param  array<string, mixed>  $opts
     */
    function wsu_progress(string $label, ?float $value = null, array $opts = []): string
    {
        if (trim($label) === '') {
            throw new InvalidArgumentException(
                'wsu_progress() must be given a $label, or it renders as an unnamed control (WCAG 4.1.2).'
            );
        }

        $max = (float) ($opts['max'] ?? 100);
        $variant = (string) ($opts['variant'] ?? 'brand');
        $allowed = ['brand', 'accent', 'success', 'danger'];
        $variant = in_array($variant, $allowed, true) ? $variant : 'brand';

        $valueAttr = $value === null ? '' : ' value="'.wsu_e((string) $value).'"';
        $text = $value === null ? '' : wsu_e((string) $value).'%';

        return '<progress class="'.wsu_e('wsu-progress wsu-progress--'.$variant).'"'
            .$valueAttr.' max="'.wsu_e((string) $max).'" aria-label="'.wsu_e($label).'">'.$text.'</progress>';
    }

    /**
     * An in-progress marker with a text label beside it.
     *
     * Same division of labour as wsu_status_dot(): the spinner is decorative
     * and aria-hidden, the word is what tells anyone, sighted or not, what is
     * happening (1.4.1). role="status" makes the whole thing a polite live
     * region, so replacing the label is announced without moving focus.
     *
     * @param  array<string, mixed>  $opts
     */
    function wsu_loading(string $label, array $opts = []): string
    {
        if (trim($label) === '') {
            throw new InvalidArgumentException(
                'wsu_loading() must be given a $label, or it renders as an unnamed control (WCAG 4.1.2).'
            );
        }

        $variant = (string) ($opts['variant'] ?? 'brand');
        $allowed = ['brand', 'accent', 'success', 'danger'];
        $variant = in_array($variant, $allowed, true) ? $variant : 'brand';

        return '<span class="'.wsu_e('wsu-loading wsu-loading--'.$variant).'" role="status">'
            .'<span class="wsu-loading__spinner" aria-hidden="true"></span>'
            .wsu_e($label).'</span>';
    }

    /**
     * A loading placeholder shape. Decoration only.
     *
     * WHY THE SHAPE ITSELF IS aria-hidden: a screen reader has nothing useful
     * to say about a grey rectangle, and announcing one per placeholder turns
     * a loading table into forty announcements. A single, visually hidden
     * role="status" span carries the announcement once for the whole group,
     * which is the whole reason this is a function and not a literal string
     * at the call site. Set `label` to an empty string on every skeleton
     * after the first in a group.
     *
     * The pulse animation is collapsed to near-instant by the global
     * prefers-reduced-motion rule in base.css, so it needs no handling here.
     * Matching packages/vue/src/components/Skeleton.vue and
     * php/resources/views/components/skeleton.blade.php.
     *
     * WHY THIS EXISTS ON A PATH WHOSE PAGE ALREADY HAS ITS DATA: not every
     * fragment this file renders is the initial page. A table refreshed by a
     * script's own fetch, or any partial rendered ahead of the response it
     * stands in for, has exactly the same "nothing to show yet" moment a Vue
     * page does, and wayne-ui-theme.js already ships to this path.
     *
     * @param  array<string, mixed>  $opts  width, height (any CSS length), label
     */
    function wsu_skeleton(array $opts = []): string
    {
        $width = (string) ($opts['width'] ?? '100%');
        $height = (string) ($opts['height'] ?? '1rem');
        $label = (string) ($opts['label'] ?? 'Loading');

        $out = '<span class="wsu-skeleton" aria-hidden="true" style="display:block;inline-size:'
            .wsu_e($width).';block-size:'.wsu_e($height).'"></span>';

        if ($label !== '') {
            $out .= '<span class="wsu-sr-only" role="status">'.wsu_e($label).'</span>';
        }

        return $out;
    }

    /**
     * A person, as a photo or as initials.
     *
     * Always named, never decorative: an avatar identifies someone, so
     * `$name` is required either way. A photo carries the name in its alt;
     * initials carry it in aria-label on the avatar itself, because two
     * capital letters read aloud as two letters are not the name they stand
     * for.
     *
     * @param  array<string, mixed>  $opts
     */
    function wsu_avatar(string $name, array $opts = []): string
    {
        if (trim($name) === '') {
            throw new InvalidArgumentException(
                'wsu_avatar() must be given a $name, or it identifies nobody (WCAG 1.1.1).'
            );
        }

        $src = $opts['src'] ?? null;
        $size = (string) ($opts['size'] ?? 'md');
        $class = 'wsu-avatar'.($size === 'sm' ? ' wsu-avatar--sm' : ($size === 'lg' ? ' wsu-avatar--lg' : ''));

        if ($src !== null && $src !== '') {
            return '<span class="'.wsu_e($class).'">'
                .'<img class="wsu-avatar__image" src="'.wsu_e($src).'" alt="'.wsu_e($name).'"></span>';
        }

        $words = array_values(array_filter(preg_split('/\s+/', trim($name)) ?: []));
        $initials = strtoupper(implode('', array_map(
            static fn (string $word): string => mb_substr($word, 0, 1),
            array_slice($words, 0, 2)
        )));

        return '<span class="'.wsu_e($class).'" role="img" aria-label="'.wsu_e($name).'">'.wsu_e($initials).'</span>';
    }

    /**
     * A sequence of dated events, read as one history.
     *
     * `<ol>` because the order is the information: reordering these entries
     * changes what happened when (1.3.2). The marker is a plain generated dot,
     * always `aria-hidden`, because the date and title beside it already carry
     * everything it would otherwise stand in for. Not the same job as
     * wsu_steps(): a timeline is a record of what already happened, a step is
     * a position in a process still under way, so the two never share a
     * marker class (finding 83).
     *
     * @param  array<int, array{time: string, datetime: string, title: string}>  $items
     */
    function wsu_timeline(array $items): string
    {
        $out = '<ol class="wsu-timeline">';

        foreach ($items as $item) {
            $out .= '<li class="wsu-timeline__item">'
                .'<span class="wsu-timeline__marker" aria-hidden="true"></span>'
                .'<time class="wsu-timeline__time" datetime="'.wsu_e($item['datetime']).'">'.wsu_e($item['time']).'</time>'
                .'<p class="wsu-timeline__title">'.wsu_e($item['title']).'</p>'
                .'</li>';
        }

        return $out.'</ol>';
    }

    /**
     * A set of disclosures, each a native `<details>`.
     *
     * The browser already maintains the open state and exposes `<summary>` as
     * a button with `aria-expanded` derived from `[open]`, so this renders no
     * script and no `data-wsu-*` hook. `content` is raw HTML, the same
     * convention wsu_tabs() uses, so a caller can build it from other wsu_*
     * helpers.
     *
     * @param  array<int, array{id?: string|int, summary: string, content: string, open?: bool}>  $items
     */
    function wsu_accordion(array $items): string
    {
        $out = '<div class="wsu-accordion">';

        foreach ($items as $index => $item) {
            $open = ! empty($item['open']) ? ' open' : '';

            $out .= '<details class="wsu-accordion__item"'.$open.'>'
                .'<summary class="wsu-accordion__summary">'
                .wsu_e($item['summary'] ?? '')
                .wsu_icon('chevron-down', ['class' => 'wsu-accordion__icon'])
                .'</summary>'
                .'<div class="wsu-accordion__panel">'.($item['content'] ?? '').'</div>'
                .'</details>';
        }

        return $out.'</div>';
    }

    /**
     * A conversation, read in the order it happened.
     *
     * `<ol>` rather than a stack of divs, for the same reason wsu_timeline()
     * is one: the sequence is the information (1.3.2). `aria-live="polite"`
     * marks it as a region that grows; a transcript rendered once and never
     * changed announces nothing extra, because a live region only speaks up
     * about changes made after it exists. It sits on the list itself rather
     * than a wrapping `role="log"`, because a non-list role on the `<ol>`
     * would leave its `<li>` children with no list to belong to.
     *
     * Which side a bubble sits on is a visual convenience, not the only way
     * to tell who is speaking: the name is always real text in the header,
     * sent or received alike (1.4.1).
     *
     * @param  array<int, array{id?: string|int, from?: string, name: string, avatar?: string, time: string, datetime: string, message: string, status?: string}>  $items
     */
    function wsu_chat(array $items, string $label = 'Conversation'): string
    {
        $out = '<ol class="wsu-chat" aria-live="polite" aria-label="'.wsu_e($label).'">';

        foreach ($items as $item) {
            $sent = ($item['from'] ?? 'received') === 'sent';
            $class = 'wsu-chat__message'.($sent ? ' wsu-chat__message--sent' : '');

            $out .= '<li class="'.wsu_e($class).'">'
                .'<span class="wsu-chat__avatar">'.wsu_avatar($item['name'], ['src' => $item['avatar'] ?? null]).'</span>'
                .'<div class="wsu-chat__content">'
                .'<div class="wsu-chat__header">'
                .'<span class="wsu-chat__name">'.wsu_e($item['name']).'</span>'
                .'<time class="wsu-chat__time" datetime="'.wsu_e($item['datetime']).'">'.wsu_e($item['time']).'</time>'
                .'</div>'
                .'<p class="wsu-chat__bubble">'.wsu_e($item['message']).'</p>'
                .(! empty($item['status']) ? '<span class="wsu-chat__status">'.wsu_e($item['status']).'</span>' : '')
                .'</div>'
                .'</li>';
        }

        return $out.'</ol>';
    }

    /**
     * A block of code with a button that copies it.
     *
     * The copy button carries no logic of its own: `data-wsu-codeblock` and
     * `data-wsu-codeblock-copy` are read by the shared runtime this path
     * loads directly, so the clipboard behaviour is one implementation
     * rather than four. The three results are real elements, present in the
     * markup and hidden with the `hidden` attribute, which is what the
     * runtime toggles; there is nothing here for a script to write in.
     *
     * `<pre>` carries `tabindex="0"` and `role="region"`, the same pairing
     * `wsu_table_start()`'s scroll wrapper uses: a line of code longer than
     * the box scrolls horizontally, and a scrollable region with nothing
     * focusable inside it is otherwise unreachable by keyboard.
     *
     * @param  array<string, mixed>  $opts
     */
    function wsu_code_block(string $code, array $opts = []): string
    {
        $lang = (string) ($opts['lang'] ?? '');
        $label = (string) ($opts['label'] ?? 'code');

        $langHtml = $lang !== '' ? '<span class="wsu-codeblock__lang">'.wsu_e($lang).'</span>' : '';

        return '<div class="wsu-codeblock" data-wsu-codeblock data-wsu-codeblock-label="'.wsu_e($label).'">'
            .'<div class="wsu-codeblock__head">'.$langHtml
            .'<button class="wsu-btn wsu-btn--outline wsu-btn--sm wsu-codeblock__copy" type="button" data-wsu-codeblock-copy>'
            .'<span class="wsu-codeblock__copy-state" data-wsu-codeblock-state="idle">'
            .wsu_icon('copy').'Copy</span>'
            .'<span class="wsu-codeblock__copy-state" data-wsu-codeblock-state="copied" hidden>'
            .wsu_icon('check').'Copied</span>'
            .'<span class="wsu-codeblock__copy-state" data-wsu-codeblock-state="failed" hidden>'
            .wsu_icon('circle-alert').'Press Control or Command C</span>'
            .'<span class="wsu-sr-only">the '.wsu_e($label).'</span>'
            .'</button>'
            .'</div>'
            .'<p class="wsu-codeblock__status wsu-sr-only" role="status" data-wsu-codeblock-status></p>'
            .'<pre class="wsu-codeblock__pre" tabindex="0" role="region" aria-label="'.wsu_e($label).'">'
            .'<code class="wsu-codeblock__code">'.wsu_e($code).'</code></pre>'
            .'</div>';
    }

    /**
     * Open a browser window frame around whatever comes between this and
     * wsu_browser_end().
     *
     * The whole toolbar is aria-hidden. Real toolbar chrome names something,
     * a site, a security state; this one only draws the shape of one, and
     * the address text is illustration rather than a place anybody is going.
     * Hiding it costs nothing, because the caller's own markup between the
     * two calls is what a reader came for and is never touched by this.
     *
     * @param  array<string, mixed>  $opts
     */
    function wsu_browser_start(array $opts = []): string
    {
        $url = (string) ($opts['url'] ?? '');
        $urlHtml = $url !== '' ? '<span class="wsu-browser__url">'.wsu_e($url).'</span>' : '';

        $allowedVariants = ['brand', 'accent', 'success', 'danger'];
        $variant = (string) ($opts['variant'] ?? '');
        $variant = in_array($variant, $allowedVariants, true) ? $variant : '';

        $class = 'wsu-browser';
        if (! empty($opts['bordered'])) {
            $class .= ' wsu-browser--bordered';
        }
        if ($variant !== '') {
            $class .= ' wsu-browser--'.$variant;
        }

        return '<div class="'.$class.'">'
            .'<div class="wsu-browser__bar" aria-hidden="true"><span class="wsu-browser__dots"></span>'.$urlHtml.'</div>'
            .'<div class="wsu-browser__content">';
    }

    function wsu_browser_end(): string
    {
        return '</div></div>';
    }

    /**
     * Open a generic window frame. See wsu_browser_start() for the toolbar;
     * the one difference is the title, which can genuinely say what the
     * window is (a filename, a session name) and so renders as real text
     * rather than being hidden with the dots beside it.
     *
     * @param  array<string, mixed>  $opts
     */
    function wsu_window_start(array $opts = []): string
    {
        $title = (string) ($opts['title'] ?? '');
        $titleHtml = $title !== '' ? '<span class="wsu-window__title">'.wsu_e($title).'</span>' : '';

        $allowedVariants = ['brand', 'accent', 'success', 'danger'];
        $variant = (string) ($opts['variant'] ?? '');
        $variant = in_array($variant, $allowedVariants, true) ? $variant : '';

        $class = 'wsu-window';
        if (! empty($opts['bordered'])) {
            $class .= ' wsu-window--bordered';
        }
        if ($variant !== '') {
            $class .= ' wsu-window--'.$variant;
        }

        return '<div class="'.$class.'">'
            .'<div class="wsu-window__bar"><span class="wsu-window__dots" aria-hidden="true"></span>'.$titleHtml.'</div>'
            .'<div class="wsu-window__content">';
    }

    function wsu_window_end(): string
    {
        return '</div></div>';
    }

    /**
     * Open a phone body frame.
     *
     * Unlike the browser and window bars, this frame's shape is itself the
     * information: it is how a sighted reader knows the content between this
     * and wsu_phone_end() is being shown as a phone screen rather than a
     * page. Hiding the whole thing with aria-hidden, the instinct that is
     * right for the other two frames, would remove that fact for anyone not
     * looking at it, so this carries role="group" and a label instead. The
     * notch has nothing of its own to say and is the one piece that stays
     * aria-hidden.
     *
     * @param  array<string, mixed>  $opts
     */
    function wsu_phone_start(array $opts = []): string
    {
        $label = (string) ($opts['label'] ?? 'Phone preview');

        $allowedVariants = ['brand', 'accent', 'success', 'danger'];
        $variant = (string) ($opts['variant'] ?? '');
        $variant = in_array($variant, $allowedVariants, true) ? $variant : '';
        $class = $variant !== '' ? 'wsu-phone wsu-phone--'.$variant : 'wsu-phone';

        return '<div class="'.$class.'" role="group" aria-label="'.wsu_e($label).'">'
            .'<span class="wsu-phone__notch" aria-hidden="true"></span>'
            .'<div class="wsu-phone__screen">';
    }

    function wsu_phone_end(): string
    {
        return '</div></div>';
    }

    /**
     * A recorded terminal session: what running something looked like, not
     * code to take away.
     *
     * wsu_code_block() already owns presenting code somebody is meant to
     * copy, with a language label and a copy button. This is for the
     * opposite case, a transcript, so it carries neither: offering to copy a
     * screenshot of a terminal would claim the lines are something they are
     * not.
     *
     * Each line's prompt is illustration rather than content, the same
     * relation wsu_timeline()'s marker has to its entry, so it is
     * aria-hidden and marked unselectable in the stylesheet. The line's own
     * text carries everything a reader needs and is never touched by that.
     *
     * @param  array<int, array{prompt?: string, text: string, highlight?: bool}>  $lines
     * @param  array<string, mixed>  $opts
     */
    function wsu_terminal(array $lines, array $opts = []): string
    {
        $label = (string) ($opts['label'] ?? 'terminal output');
        $nowrap = ! empty($opts['nowrap']);

        $allowedVariants = ['brand', 'accent', 'success', 'danger'];
        $variant = (string) ($opts['variant'] ?? '');
        $variant = in_array($variant, $allowedVariants, true) ? $variant : '';

        $class = 'wsu-terminal';
        if ($nowrap) {
            $class .= ' wsu-terminal--nowrap';
        }
        if ($variant !== '') {
            $class .= ' wsu-terminal--'.$variant;
        }

        $out = '<pre class="'.$class.'" tabindex="0" role="region" aria-label="'.wsu_e($label).'">';

        foreach ($lines as $line) {
            $prompt = (string) ($line['prompt'] ?? '');
            $promptHtml = $prompt !== '' ? '<span class="wsu-terminal__prompt" aria-hidden="true">'.wsu_e($prompt).'</span>' : '';
            $lineClass = ! empty($line['highlight']) ? 'wsu-terminal__line wsu-terminal__line--highlight' : 'wsu-terminal__line';
            $out .= '<code class="'.$lineClass.'">'.$promptHtml.wsu_e($line['text'] ?? '').'</code>';
        }

        return $out.'</pre>';
    }

    /**
     * A count to a fixed moment: a registration deadline, an application
     * closing.
     *
     * The digits are cosmetic; the `<time>` beside the label is what a
     * screen reader user needs, labelled by that sentence and read on
     * request rather than announced on every tick, because a live region
     * repeating itself every second would drown out the rest of the page.
     * `data-wsu-countdown` hands the ticking to the shared runtime this path
     * loads directly, so the behaviour is one implementation rather than
     * four.
     *
     * The pause button is the WCAG 2.2.2 mechanism for a display that moves
     * on its own for more than five seconds with nothing essential about
     * that movement: it freezes the digits and the `<time>` text, never the
     * target moment itself, which keeps arriving on schedule either way.
     *
     * @param  string  $target  ISO 8601 moment this counts down to.
     * @param  string  $label  The sentence read beside the digits, e.g. "Registration closes in".
     * @param  array<string, mixed>  $opts  `subject`: the noun used once the target has passed, e.g. "Registration is closed." Defaults to "Time".
     */
    function wsu_countdown(string $target, string $label = 'Time remaining', array $opts = []): string
    {
        $subject = (string) ($opts['subject'] ?? 'Time');
        $labelId = (string) ($opts['id'] ?? wsu_unique_id('countdown-'.wsu_slug($label).'-label'));

        return '<div class="wsu-countdown" data-wsu-countdown data-wsu-countdown-target="'.wsu_e($target).'" data-wsu-countdown-label="'.wsu_e($subject).'">'
            .'<p class="wsu-countdown__label" id="'.wsu_e($labelId).'">'.wsu_e($label).'</p>'
            .'<time class="wsu-countdown__value" role="timer" aria-live="off" aria-labelledby="'.wsu_e($labelId).'" data-wsu-countdown-time datetime="P0DT0H0M0S">'
            .'<span class="wsu-countdown__segment"><span class="wsu-countdown__number" data-wsu-countdown-days>00</span><span class="wsu-countdown__unit">days</span></span>'
            .'<span class="wsu-countdown__segment"><span class="wsu-countdown__number" data-wsu-countdown-hours>00</span><span class="wsu-countdown__unit">hours</span></span>'
            .'<span class="wsu-countdown__segment"><span class="wsu-countdown__number" data-wsu-countdown-minutes>00</span><span class="wsu-countdown__unit">minutes</span></span>'
            .'<span class="wsu-countdown__segment"><span class="wsu-countdown__number" data-wsu-countdown-seconds>00</span><span class="wsu-countdown__unit">seconds</span></span>'
            .'</time>'
            .'<button type="button" class="wsu-btn wsu-btn--outline wsu-btn--sm wsu-countdown__pause" data-wsu-countdown-pause aria-pressed="false">'
            .'<span class="wsu-countdown__pause-state" data-wsu-countdown-pause-state="running">'.wsu_icon('pause').'Pause</span>'
            .'<span class="wsu-countdown__pause-state" data-wsu-countdown-pause-state="paused" hidden>'.wsu_icon('play').'Resume</span>'
            .'</button>'
            .'<p class="wsu-countdown__status wsu-sr-only" role="status" data-wsu-countdown-status></p>'
            .'</div>';
    }

    /**
     * A short list of facts, shown one at a time: an announcement strip
     * rather than a marketing carousel.
     *
     * Every item is real markup in the response, always; only which one
     * `data-wsu-rotate-active` marks, and therefore which one components.css
     * renders at full opacity, ever changes. A screen reader user who
     * reaches this control gets the whole list, in document order, whatever
     * happens to be showing at that moment, so nothing here depends on
     * catching a phrase before it rotates away.
     *
     * The pause button is the same WCAG 2.2.2 mechanism `wsu_countdown()`
     * carries, for the same reason: this moves on its own, indefinitely,
     * with nothing essential riding on the rotation itself.
     *
     * @param  array<int, string>  $items  At least two, or the second item never rotates in.
     * @param  string  $label  Names the list for screen reader users, e.g. "Announcements".
     * @param  array<string, mixed>  $opts  `interval`: milliseconds between rotations, default 5000.
     */
    function wsu_text_rotate(array $items, string $label = 'Announcements', array $opts = []): string
    {
        $interval = (int) ($opts['interval'] ?? 5000);
        $labelId = (string) ($opts['id'] ?? wsu_unique_id('rotate-'.wsu_slug($label).'-label'));

        $listItems = '';
        foreach ($items as $index => $item) {
            $active = $index === 0 ? ' data-wsu-rotate-active' : '';
            $listItems .= '<li class="wsu-rotator__item"'.$active.'>'.wsu_e($item).'</li>';
        }

        return '<div class="wsu-rotator" data-wsu-rotate data-wsu-rotate-interval="'.$interval.'">'
            .'<p class="wsu-rotator__label" id="'.wsu_e($labelId).'">'.wsu_e($label).'</p>'
            .'<ul class="wsu-rotator__list" aria-labelledby="'.wsu_e($labelId).'">'.$listItems.'</ul>'
            .'<button type="button" class="wsu-btn wsu-btn--icon wsu-btn--ghost wsu-rotator__pause" data-wsu-rotate-pause aria-pressed="false">'
            .'<span class="wsu-rotator__pause-state" data-wsu-rotate-pause-state="running">'
            .wsu_icon('pause').'<span class="wsu-sr-only">Pause '.wsu_e(strtolower($label)).'</span></span>'
            .'<span class="wsu-rotator__pause-state" data-wsu-rotate-pause-state="paused" hidden>'
            .wsu_icon('play').'<span class="wsu-sr-only">Resume '.wsu_e(strtolower($label)).'</span></span>'
            .'</button>'
            .'</div>';
    }

    /**
     * Open a card.
     *
     * The title renders as a real heading rather than a styled <p>, so a card
     * contributes to the document outline and a screen reader user can jump between
     * cards with heading navigation. `level` exists because a card's correct heading
     * level depends on where the page put it, and guessing h2 every time produces
     * outlines that skip levels.
     *
     * WHY THE CARD ITSELF CARRIES NO aria-labelledby: a `<div>` has no implicit
     * role, and ARIA ignores a labelling attribute on an element with a
     * generic role, so `aria-labelledby` here would sit in the markup and name
     * nothing. apps/examples/static-html/index.html gives the id to the
     * heading and points a real landmark inside the card, its `<form>`, at
     * that id instead, which is the pattern to follow at the call site: give
     * `title` here for the heading and id, then label whatever landmark is
     * actually inside the card.
     *
     * WHY THE ID GOES THROUGH wsu_unique_id(): the id is a slug of the title,
     * and two cards titled the same thing would otherwise derive the same
     * heading id, so a landmark inside the second card that points at it
     * names the first card's heading instead. Only reached when the caller
     * has not supplied their own id.
     *
     * @param  array<string, mixed>  $opts
     */
    function wsu_card_start(array $opts = []): string
    {
        $title = $opts['title'] ?? null;
        $level = max(1, min(6, (int) ($opts['level'] ?? 2)));
        $titleId = $opts['id'] ?? ($title !== null ? wsu_unique_id('card-'.wsu_slug((string) $title)) : null);

        $out = '<div class="wsu-card"'.wsu_attrs([
            'style' => $opts['style'] ?? null,
        ]).">\n";

        if ($title !== null && $title !== '') {
            $out .= '  <h'.$level.' class="wsu-card__title" id="'.wsu_e($titleId).'">'
                .wsu_e($title).'</h'.$level.">\n";
        }

        return $out;
    }

    /**
     * Close a card, optionally with a footer of actions.
     *
     * @param  array<string, mixed>  $opts
     */
    function wsu_card_end(array $opts = []): string
    {
        $footer = $opts['footer_html'] ?? null;

        return ($footer !== null && $footer !== ''
            ? '  <div class="wsu-card__footer">'.$footer."</div>\n"
            : '')."</div>\n";
    }

    /**
     * Open a modal dialog, built on the native <dialog> element.
     *
     * WHY native and not a hand-rolled overlay: showModal() gives focus
     * trapping, Escape to close, an inert backdrop, top-layer rendering and
     * the correct role, all from the browser rather than reimplemented here.
     * Matching php/resources/views/components/dialog.blade.php.
     *
     * WHY the close button is type="submit" inside a <form method="dialog">
     * rather than a script listener on it: submitting that form closes the
     * dialog with no JavaScript of its own. Opening it still needs one line
     * the caller writes, because a <dialog> has no attribute that shows it on
     * load and nothing in the shared runtime opens one automatically, on this
     * path or on Blade's:
     *
     *     document.getElementById('drop-course').showModal()
     *
     * @param  array<string, mixed>  $opts  id (required), title, dismissible
     */
    function wsu_dialog_start(array $opts = []): string
    {
        $id = (string) ($opts['id'] ?? '');
        $title = $opts['title'] ?? null;
        $dismissible = (bool) ($opts['dismissible'] ?? true);
        $titleId = $id.'-title';
        $hasTitle = $title !== null && $title !== '';

        ob_start(); ?>
<dialog class="wsu-dialog" id="<?= wsu_e($id) ?>"<?= $hasTitle ? ' aria-labelledby="'.wsu_e($titleId).'"' : '' ?>>
  <form method="dialog">
    <div class="wsu-dialog__header">
<?php if ($hasTitle) { ?>
      <?php // No class: Dialog.vue and both static templates name the heading
            // with an id alone. `wsu-dialog__title` had no rule in
            // components.css, so it styled nothing and split the four paths.?>
      <h2 id="<?= wsu_e($titleId) ?>"><?= wsu_e($title) ?></h2>
<?php }
if ($dismissible) { ?>
      <button class="wsu-btn wsu-btn--icon wsu-btn--ghost" type="submit" value="dismiss">
        <span class="wsu-sr-only">Close dialog</span>
        <?= wsu_icon('x') ?>

      </button>
<?php } ?>
    </div>
  </form>

<?php return (string) ob_get_clean();
    }

    /**
     * Close a dialog opened with wsu_dialog_start(), optionally with a
     * footer of actions.
     *
     * @param  array<string, mixed>  $opts
     */
    function wsu_dialog_end(array $opts = []): string
    {
        $footer = $opts['footer_html'] ?? null;

        return ($footer !== null && $footer !== ''
            ? '  <div class="wsu-dialog__footer">'.$footer."</div>\n"
            : '')."</dialog>\n";
    }

    /**
     * Open a data table inside its scrollable region.
     *
     * WHY the wrapper carries tabindex and role="region": a table wider than its
     * column scrolls horizontally, and a scrollable area that cannot be reached from
     * the keyboard is content a keyboard user cannot read (WCAG 2.1.1). The tabindex
     * makes the scroller focusable; the role and the label make it announce what it
     * is rather than "group".
     *
     * WHY the caption is required and not optional: it is the table's accessible
     * name, and it is the only way a screen reader user landing on the region knows
     * what they are reading. aria-labelledby points at it rather than duplicating
     * the text.
     *
     * WHY THE ID GOES THROUGH wsu_unique_id(): the id is a slug of the
     * caption, and two tables captioned the same thing would otherwise derive
     * the same id, one `aria-labelledby` resolving to the wrong table's
     * caption. Only reached when the caller has not supplied their own id.
     *
     * @param  array<string, mixed>  $opts
     */
    function wsu_table_start(string $caption, array $opts = []): string
    {
        $id = (string) ($opts['id'] ?? wsu_unique_id('table-'.wsu_slug($caption)));
        $captionId = $id.'-caption';

        $class = wsu_classes([
            'wsu-table' => true,
            'wsu-table--zebra' => (bool) ($opts['zebra'] ?? true),
        ]);

        $out = '<div class="wsu-table-wrap" tabindex="0" role="region" aria-labelledby="'.wsu_e($captionId).'">'."\n"
            .'  <table class="'.wsu_e($class).'" id="'.wsu_e($id).'">'."\n"
            .'    <caption id="'.wsu_e($captionId).'">'.wsu_e($caption)."</caption>\n";

        if (isset($opts['head_html'])) {
            $out .= '    <thead>'.$opts['head_html']."</thead>\n";
        }

        return $out."    <tbody>\n";
    }

    /** Close a data table. */
    function wsu_table_end(array $opts = []): string
    {
        $out = "    </tbody>\n";

        if (isset($opts['foot_html'])) {
            $out .= '    <tfoot>'.$opts['foot_html']."</tfoot>\n";
        }

        return $out."  </table>\n</div>\n";
    }

    /**
     * Tabs.
     *
     * Default renders real links with `aria-current`, because a tab set whose
     * panels only exist after JavaScript runs cannot be linked to, cannot be
     * opened in a new tab, loses its state on refresh, and disappears entirely
     * if the script fails. Each item needs `label` and `url`, plus `current`
     * on whichever one is the current page.
     *
     * `js` opts into the scripted variant, which is real: every panel is in
     * the document, `data-wsu-tabs` hands the widget to the shared runtime in
     * packages/css/src/theme.js, and that runtime drives the arrow keys,
     * Home, End and the roving tabindex on this markup exactly as it does on
     * the Blade and raw-PHP-via-Vue paths. Each item then needs `id`, `label`
     * and `content` (trusted HTML, rendered as-is, the same convention
     * `wsu_empty()`'s `action_html` uses), plus `current` on whichever tab
     * should open selected; the first tab is used when none is marked.
     *
     * @param  list<array<string, mixed>>  $items
     * @param  array<string, mixed>  $opts
     */
    function wsu_tabs(array $items, array $opts = []): string
    {
        $label = (string) ($opts['label'] ?? 'Sections');

        if (empty($opts['js'])) {
            $links = '';
            foreach ($items as $item) {
                $current = ! empty($item['current']);
                $links .= '<a class="wsu-tabs__tab" href="'.wsu_url($item['url'] ?? null).'"'
                    .($current ? ' aria-current="page" aria-selected="true"' : '')
                    .'>'.wsu_e($item['label'] ?? '').'</a>';
            }

            return '<div class="wsu-tabs">'
                .'<nav class="wsu-tabs__list" aria-label="'.wsu_e($label).'">'.$links.'</nav>'
                .'<div class="wsu-tabs__panel">'.(string) ($opts['panel_html'] ?? '').'</div>'
                .'</div>';
        }

        $selectedIndex = 0;
        foreach (array_values($items) as $index => $item) {
            if (! empty($item['current'])) {
                $selectedIndex = $index;
                break;
            }
        }

        $tabButtons = '';
        $panels = '';
        foreach (array_values($items) as $index => $item) {
            $id = wsu_e((string) ($item['id'] ?? $index));
            $selected = $index === $selectedIndex;

            $tabButtons .= '<button class="wsu-tabs__tab" type="button" role="tab" id="tab-'.$id.'" '
                .'aria-controls="panel-'.$id.'" aria-selected="'.($selected ? 'true' : 'false').'" '
                .'tabindex="'.($selected ? '0' : '-1').'">'.wsu_e($item['label'] ?? '').'</button>';

            $panels .= '<div class="wsu-tabs__panel" role="tabpanel" id="panel-'.$id.'" '
                .'aria-labelledby="tab-'.$id.'" tabindex="0"'.($selected ? '' : ' hidden').'>'
                .(string) ($item['content'] ?? '').'</div>';
        }

        return '<div class="wsu-tabs" data-wsu-tabs>'
            .'<div class="wsu-tabs__list" role="tablist" aria-label="'.wsu_e($label).'">'.$tabButtons.'</div>'
            .$panels
            .'</div>';
    }

    /**
     * A set of slides, moved between with Previous, Next or a row of dots.
     *
     * The dots are `wsu_tabs()` under a different name: `role="tablist"`, a
     * roving tabindex, Left/Right/Home/End. `data-wsu-carousel` hands that
     * keyboard pattern to the same `selectTab()` the tab set uses in
     * packages/css/src/theme.js, so a dot, an arrow key on a dot, and a press
     * of Previous or Next all keep aria-selected, tabindex and hidden in
     * agreement.
     *
     * It never advances on its own. WCAG 2.2.2 requires a way to pause
     * anything that moves without being asked; a carousel that only moves
     * because someone pressed something does not trigger that, so this
     * renders no autoplay and no pause button to go with one. wsu_text_rotate()
     * is the function for content that should rotate unattended, and it
     * carries the pause control that decision requires.
     *
     * `wsu-carousel__status` is where that same script announces the slide
     * Previous and Next just moved to: those two buttons keep focus on
     * themselves rather than moving it to a dot, so without this a screen
     * reader user who presses one hears nothing change. It renders empty and
     * is filled only once a control here is used, never turned into the live
     * region itself, which would announce on every autoplay tick if this
     * carousel ever grew one.
     *
     * @param  array<int, array{id?: string|int, label: string, content: string}>  $slides
     */
    function wsu_carousel(array $slides, string $label): string
    {
        $panels = '';
        $tabs = '';

        foreach (array_values($slides) as $index => $slide) {
            $id = wsu_e((string) ($slide['id'] ?? $index));
            $selected = $index === 0;

            $panels .= '<div class="wsu-carousel__slide" role="tabpanel" aria-roledescription="slide" '
                .'id="carousel-panel-'.$id.'" aria-labelledby="carousel-tab-'.$id.'" tabindex="0"'
                .($selected ? '' : ' hidden').'>'.(string) ($slide['content'] ?? '').'</div>';

            $tabs .= '<button class="wsu-carousel__tab" type="button" role="tab" id="carousel-tab-'.$id.'" '
                .'aria-controls="carousel-panel-'.$id.'" aria-selected="'.($selected ? 'true' : 'false').'" '
                .'tabindex="'.($selected ? '0' : '-1').'">'
                .'<span class="wsu-sr-only">Slide '.($index + 1).': '.wsu_e($slide['label'] ?? '').'</span>'
                .'</button>';
        }

        return '<div class="wsu-carousel" data-wsu-carousel role="region" aria-roledescription="carousel" aria-label="'.wsu_e($label).'">'
            .'<div class="wsu-carousel__slides">'.$panels.'</div>'
            .'<p class="wsu-carousel__status wsu-sr-only" role="status" data-wsu-carousel-status></p>'
            .'<div class="wsu-carousel__controls">'
            .'<button type="button" class="wsu-carousel__prev" aria-label="Previous slide">'.wsu_icon('chevron-left').'</button>'
            .'<div class="wsu-carousel__dots" role="tablist" aria-label="Slides in '.wsu_e($label).'">'.$tabs.'</div>'
            .'<button type="button" class="wsu-carousel__next" aria-label="Next slide">'.wsu_icon('chevron-right').'</button>'
            .'</div>'
            .'</div>';
    }

    /**
     * The `options` shape a select and a radio group both accept: a plain
     * list, where each entry is its own value and its own label, or a map of
     * value => label, because both are what a controller naturally has on
     * hand.
     *
     *     ['Fall', 'Winter', 'Spring']                        list: value === label
     *     ['fall' => 'Fall 2027', 'winter' => 'Winter 2027']  map: key is the value
     *     [1 => 'Freshman', 2 => 'Sophomore']                 map: key is the value, "1" and "2"
     *
     * WHY THIS IS array_is_list() ON THE WHOLE ARRAY, NOT is_int() ON EACH PAIR
     * -----------------------------------------------------------------------
     * PHP coerces a numeric string key to an int when it builds the array, so
     * `[1 => 'Freshman', 2 => 'Sophomore']` and a plain list re-keyed 0, 1 by
     * `['Freshman', 'Sophomore']` hand a foreach loop the exact same shape of
     * pair: an int key, a string value. Deciding per pair cannot tell them
     * apart and reads the first as the second, which renders
     * `value="Freshman"` and submits a display string where the server asked
     * for the identifier `1`. array_is_list() looks at the whole array
     * instead: keys 0, 1, 2 in order and nothing else is a list, and
     * `[1 => …, 2 => …]` is not one, because a list never starts at 1. That
     * is the one fact PHP kept about the caller's intent, so this reads only
     * that, once, rather than guessing pair by pair.
     *
     * Mirrors WSU\WayneUi\Support\Options::map() for the Blade path.
     *
     * @param  array<int|string, mixed>  $options
     * @return array<string, mixed> value => label, in the order given
     */
    function wsu_options_map(array $options): array
    {
        $isList = array_is_list($options);

        $map = [];

        foreach ($options as $optionValue => $optionLabel) {
            $value = $isList ? (string) $optionLabel : (string) $optionValue;
            $map[$value] = $optionLabel;
        }

        return $map;
    }

    /**
     * A labelled form control, wired to its hint and its error.
     *
     * Everything that makes this accessible is derived rather than asked for: the id
     * from the name, aria-describedby from whichever of the hint and the error
     * exist, aria-invalid from whether there is a message. A developer who passes a
     * name and a label gets a conformant field; there is no correct-usage
     * incantation to remember and therefore none to forget.
     *
     * "(required)" as a word rather than a bare asterisk: a `*` is announced as
     * "star" by some screen readers and skipped entirely by others, so the one piece
     * of information the marker exists to convey is the one it fails to convey
     * (WCAG 3.3.2).
     *
     * The error is text, carries an icon, and is tied to the control through
     * aria-describedby, never the red border alone (WCAG 1.4.1, 3.3.1).
     *
     * @param  array<string, mixed>  $opts  name, label, type, value, hint, error,
     *                                      required, options (for a select)
     */
    function wsu_field(array $opts = []): string
    {
        $name = (string) ($opts['name'] ?? '');
        $type = (string) ($opts['type'] ?? 'text');
        $id = (string) ($opts['id'] ?? ($name !== '' ? $name : 'field'));
        $label = $opts['label'] ?? null;
        $hint = $opts['hint'] ?? null;
        $error = $opts['error'] ?? null;
        $required = (bool) ($opts['required'] ?? false);

        $hintId = $hint !== null && $hint !== '' ? $id.'-hint' : null;
        $errorId = $error !== null && $error !== '' ? $id.'-error' : null;

        $describedBy = implode(' ', array_filter([$hintId, $errorId]));

        // A checkbox labels itself, so it is a <label> wrapping the control
        // rather than a field block with a separate <label for>. It still
        // gets the same hint, error and required wiring as every other
        // field: ticking a box is a form control like any other, and someone
        // who fails to tick a required one has to be told so, sighted or
        // not. Matching
        // php/resources/views/components/form/checkbox.blade.php.
        if ($type === 'checkbox') {
            ob_start(); ?>
<div class="wsu-field">
  <label class="wsu-checkbox" for="<?= wsu_e($id) ?>">
    <input type="checkbox"<?= wsu_attrs([
        'id' => $id,
        'name' => $name,
        'value' => $opts['value'] ?? null,
        'checked' => (bool) ($opts['checked'] ?? false),
        'required' => $required,
        'aria-invalid' => $errorId !== null ? 'true' : null,
        'aria-describedby' => $describedBy !== '' ? $describedBy : null,
    ]) ?>>
    <span><?= wsu_e($label) ?><?php if ($required) { ?> <span class="wsu-field__required">(required)</span><?php } ?></span>
  </label>
<?php /* After the control, not before: unlike a text field there is nothing to
         read ahead of a toggle, and the label already sits on it. Matches
         packages/vue/src/components/Checkbox.vue's order. */ ?>
<?php if ($hintId !== null) { ?>
  <p class="wsu-field__hint" id="<?= wsu_e($hintId) ?>"><?= wsu_e($hint) ?></p>
<?php }
if ($errorId !== null) { ?>
  <p class="wsu-field__error" id="<?= wsu_e($errorId) ?>">
    <?= wsu_icon('circle-alert') ?>

    <?= wsu_e($error) ?>

  </p>
<?php } ?>
</div>
<?php return (string) ob_get_clean();
        }

        // A single radio button is a control that can be switched on and
        // never off, which is not a useful thing, so this always renders the
        // group: a <fieldset>, a <legend> naming the question, and one
        // labelled <input> per option. Matching
        // php/resources/views/components/form/radio.blade.php.
        //
        // WHY the fieldset itself carries the id and tabindex="-1": an error
        // summary link lands on a field's id, and for an input or a select
        // that id sits on a focusable element, so following the link puts
        // the keyboard on the thing that failed. A <fieldset> is not
        // focusable on its own; without the negative tabindex the link
        // scrolls the group into view and leaves focus at the top of the
        // document, which helps a sighted mouse user and nobody else.
        if ($type === 'radio') {
            $selected = (string) ($opts['value'] ?? '');

            // The same option shape wsu_field(['type' => 'select']) already
            // accepts: a plain list uses its own text as the value, an
            // associative array's keys are the values. wsu_options_map() is
            // the one place that decides which shape this is.
            $options = wsu_options_map((array) ($opts['options'] ?? []));

            ob_start(); ?>
<fieldset class="wsu-field" id="<?= wsu_e($id) ?>" tabindex="-1"<?= wsu_attrs([
    'aria-invalid' => $errorId !== null ? 'true' : null,
    'aria-describedby' => $describedBy !== '' ? $describedBy : null,
]) ?>>
<?php if ($label !== null && $label !== '') { ?>
  <legend class="wsu-field__label"><?= wsu_e($label) ?><?php if ($required) { ?> <span class="wsu-field__required">(required)</span><?php } ?></legend>
<?php } ?>
<?php /* Before the options, after the legend: the hint answers the question
         the legend asks, and reads before the choices rather than after
         them. Matches packages/vue/src/components/RadioGroup.vue. */ ?>
<?php if ($hintId !== null) { ?>
  <p class="wsu-field__hint" id="<?= wsu_e($hintId) ?>"><?= wsu_e($hint) ?></p>
<?php } ?>
<?php foreach ($options as $optionValue => $optionLabel) {
    // wsu_options_map() hands back an array, and PHP itself re-coerces a
    // purely numeric string key ("1", "2") back into an int on the way in,
    // the same coercion this whole fix works around. Casting once here
    // keeps wsu_slug()'s typed parameter and the strict comparison below
    // both talking to the same string wsu_options_map() decided on.
    $optionValue = (string) $optionValue;

    // Two option values that slug to the same thing (`Yes!` and `Yes?`,
    // `yes` and `Yes`) would otherwise derive the same id, and both labels
    // would point at whichever radio rendered first.
    $optionId = wsu_unique_id($id.'-'.wsu_slug($optionValue)); ?>
  <label class="wsu-radio" for="<?= wsu_e($optionId) ?>">
    <input type="radio"<?= wsu_attrs([
        'id' => $optionId,
        'name' => $name,
        'value' => $optionValue,
        'checked' => $optionValue === $selected,
        'required' => $required,
    ]) ?>>
    <span><?= wsu_e($optionLabel) ?></span>
  </label>
<?php }
if ($errorId !== null) { ?>
  <p class="wsu-field__error" id="<?= wsu_e($errorId) ?>">
    <?= wsu_icon('circle-alert') ?>

    <?= wsu_e($error) ?>

  </p>
<?php } ?>
</fieldset>
<?php return (string) ob_get_clean();
        }

        $shared = [
            'id' => $id,
            'name' => $name,
            'required' => $required,
            'aria-invalid' => $errorId !== null ? 'true' : null,
            'aria-describedby' => $describedBy !== '' ? $describedBy : null,
            'placeholder' => $opts['placeholder'] ?? null,
            'autocomplete' => $opts['autocomplete'] ?? null,
        ];

        ob_start(); ?>
<div class="wsu-field">
<?php if ($label !== null && $label !== '') { ?>
  <label class="wsu-field__label" for="<?= wsu_e($id) ?>"><?= wsu_e($label) ?><?php
    if ($required) { ?>
    <span class="wsu-field__required">(required)</span><?php } ?></label>
<?php } ?>

<?php /* Above the control, so it is read before the user starts typing or
         choosing rather than discovered afterwards. Matches
         packages/vue/src/components/{Input,Select,Textarea}.vue. */ ?>
<?php if ($hintId !== null) { ?>
  <p class="wsu-field__hint" id="<?= wsu_e($hintId) ?>"><?= wsu_e($hint) ?></p>
<?php } ?>

<?php if ($type === 'textarea') { ?>
  <textarea class="wsu-textarea"<?= wsu_attrs($shared + ['rows' => $opts['rows'] ?? null]) ?>><?= wsu_e($opts['value'] ?? '') ?></textarea>
<?php } elseif ($type === 'select') { ?>
  <select class="wsu-select"<?= wsu_attrs($shared) ?>>
<?php foreach (wsu_options_map((array) ($opts['options'] ?? [])) as $value => $text) { ?>
    <option<?= wsu_attrs([
        'value' => $value,
        'selected' => (string) ($opts['value'] ?? '') === (string) $value,
    ]) ?>><?= wsu_e($text) ?></option>
<?php } ?>
  </select>
<?php } else { ?>
  <input class="wsu-input"<?= wsu_attrs($shared + [
      'type' => $type,
      'value' => $opts['value'] ?? null,
  ]) ?>>
<?php }

if ($errorId !== null) { ?>
  <p class="wsu-field__error" id="<?= wsu_e($errorId) ?>">
    <?= wsu_icon('circle-alert') ?>

    <?= wsu_e($error) ?>

  </p>
<?php } ?>
</div>
<?php return (string) ob_get_clean();
    }

    /**
     * The list of everything that failed validation, at the top of the form.
     *
     * WHY this exists as well as each field's own error message: after a
     * failed submit the browser puts focus back at the top of the document.
     * A sighted user sees a page of red; a screen reader user hears the page
     * title and nothing else, and has to walk the entire form to discover
     * which field is wrong.
     *
     * So the summary is focusable (tabindex="-1") and every entry links to the
     * id of the field it describes. Matching
     * php/resources/views/components/form/error-summary.blade.php, with one
     * difference: there is no request-scoped error bag to read here, because
     * there is no framework holding one. $errors is supplied directly by the
     * caller, field id (the same id wsu_field() gave that field) to message.
     *
     * role="alert" is left off by default and theme.js's initErrorSummary()
     * moves focus here instead: ErrorSummary.vue's own comment is why, a live
     * region and a newly focused element announce the same content twice.
     * There is no Vue-style repeated-submission case to weigh against that
     * here, because every arrival on this path is a full page load, so the
     * element receiving focus is always one the browser just created rather
     * than one already sitting in the DOM with unchanged text; a screen reader
     * announces a freshly focused element regardless. Pass `autofocus: false`
     * for the rare page that moves focus somewhere else deliberately: this
     * then renders role="alert" so the summary is still announced, and opts
     * itself out of initErrorSummary() so the runtime does not also try to
     * focus it, which combined with role="alert" is the exact defect this
     * replaces.
     *
     * @param  array<string, string>  $errors  field id => message
     * @param  array<string, mixed>  $opts  id, title, autofocus, attrs
     */
    function wsu_error_summary(array $errors = [], array $opts = []): string
    {
        if ($errors === []) {
            return '';
        }

        $id = (string) ($opts['id'] ?? 'error-summary');
        $count = count($errors);

        $title = $opts['title'] ?? ($count === 1
            ? 'There is a problem with one answer.'
            : 'There are problems with '.$count.' answers.');

        $autofocus = (bool) ($opts['autofocus'] ?? true);
        $role = $autofocus ? '' : ' role="alert"';

        // `attrs` is how a caller opts a specific instance out of theme.js's
        // auto-focus, with data-wsu-error-summary="component", the same
        // mechanism ErrorSummary.vue uses to manage its own focus instead.
        // Applied automatically when autofocus is off, since role="alert"
        // and the runtime's own focus() landing together is the thing being
        // avoided, not something left for the caller to remember.
        $attrsArray = (array) ($opts['attrs'] ?? []);
        if (! $autofocus && ! array_key_exists('data-wsu-error-summary', $attrsArray)) {
            $attrsArray['data-wsu-error-summary'] = 'component';
        }
        $attrs = wsu_attrs($attrsArray);

        ob_start(); ?>
<div class="wsu-error-summary" id="<?= wsu_e($id) ?>"<?= $role ?> tabindex="-1"<?= $attrs ?>>
  <h2><?= wsu_e($title) ?></h2>

  <ul class="wsu-error-summary__list">
<?php foreach ($errors as $fieldId => $message) { ?>
    <li><a href="#<?= wsu_e((string) $fieldId) ?>"><?= wsu_e($message) ?></a></li>
<?php } ?>
  </ul>
</div>
<?php return (string) ob_get_clean();
    }

    /**
     * Pagination.
     *
     * WHY <nav> with a label: a page may paginate two lists, and "pagination" twice
     * in the landmark list tells a screen reader user nothing about which is which.
     *
     * WHY the current page is still an <a> with aria-current rather than a span:
     * this matches the static template, where the pill is the same control in both
     * states and chrome.css styles the attribute. Disabled ends are spans, because
     * an <a> with no href is not focusable and announces as plain text anyway.
     *
     * @param  array<int, array<string, mixed>>  $links
     */
    function wsu_pagination(array $links, array $opts = []): string
    {
        if ($links === []) {
            return '';
        }

        $label = (string) ($opts['label'] ?? 'Pagination');

        ob_start(); ?>
<nav class="wsu-pagination" aria-label="<?= wsu_e($label) ?>">
  <ul class="wsu-pagination__list">
<?php foreach ($links as $link) {
    $link = (array) $link;
    $url = $link['url'] ?? null;
    $icon = $link['icon'] ?? null;
    $name = $link['aria_label'] ?? null;
    $text = (string) ($link['label'] ?? ''); ?>
<?php if ($url === null) { ?>
    <li><span class="wsu-pagination__link" aria-disabled="true"<?= wsu_attrs(['aria-label' => $name]) ?>><?php
        echo $icon !== null ? wsu_icon((string) $icon) : wsu_e($text); ?></span></li>
<?php } else { ?>
    <li><a class="wsu-pagination__link" href="<?= wsu_url((string) $url) ?>"<?= wsu_attrs([
        'aria-current' => ! empty($link['current']) ? 'page' : null,
        'aria-label' => $name,
    ]) ?>><?php echo $icon !== null ? wsu_icon((string) $icon) : wsu_e($text); ?></a></li>
<?php }
} ?>
  </ul>
</nav>
<?php return (string) ob_get_clean();
    }

    /**
     * "There is nothing here yet."
     *
     * An empty region with no explanation is indistinguishable from a page that
     * failed to load, so this always says something and usually offers the action
     * that would fill it.
     *
     * role="status" so the message is announced when a filter or a search empties
     * the list. Otherwise a screen reader user applies a filter, hears nothing,
     * and has to go looking for the results that are not there.
     *
     * @param  array<string, mixed>  $opts
     */
    function wsu_empty(array $opts = []): string
    {
        $out = '<div class="wsu-empty"'.wsu_attrs([
            'role' => ($opts['live'] ?? true) ? 'status' : null,
        ]).">\n";

        if (isset($opts['icon'])) {
            // Display size is a class in components.css, never an inline style, so
            // this path and the Blade one emit identical markup.
            $out .= '  '.wsu_icon((string) $opts['icon'], ['class' => 'wsu-icon--lg'])."\n";
        }

        if (isset($opts['message'])) {
            $out .= '  <p>'.wsu_e($opts['message'])."</p>\n";
        }

        if (isset($opts['action_html'])) {
            $out .= '  '.$opts['action_html']."\n";
        }

        return $out."</div>\n";
    }
}
