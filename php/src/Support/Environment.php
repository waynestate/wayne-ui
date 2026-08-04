<?php

declare(strict_types=1);

namespace WSU\WayneUi\Support;

/**
 * Decides whether the non-production ribbon should appear, and what it says.
 *
 * WHY the wording is required and not optional
 * ---------------------------------------------------------------------------
 * WayneUI 1.x indicated a non-production environment by recolouring the whole
 * navigation bar maroon. That is information conveyed by colour alone, a WCAG
 * 1.4.1 failure, and, more to the point, a person who cannot distinguish the
 * two greens has no way at all to tell whether the record they are editing is
 * real. The colour is kept here because it is a familiar and useful cue, but it
 * is attached to a strip that says which environment this is in words.
 */
final class Environment
{
    /**
     * The current environment name, or null when nothing is bound (console
     * rendering, standalone use).
     */
    public static function name(): ?string
    {
        $env = app()->environment();

        return is_string($env) && $env !== '' ? $env : null;
    }

    /**
     * Is this a production environment?
     *
     * The set of names that count as production is configurable because WSU
     * applications are not consistent about it: `production`, `prod` and
     * `live` all appear in the estate, and an application that calls it `live`
     * must not show a staging ribbon to real students.
     */
    public static function isProduction(): bool
    {
        $name = self::name();

        if ($name === null) {
            return true; // Fail closed: no environment information means no ribbon.
        }

        $production = (array) config('wayne-ui.environment.production', ['production']);

        return in_array($name, array_map('strval', $production), true);
    }

    /**
     * Should the ribbon render?
     */
    public static function shouldShowRibbon(): bool
    {
        return (bool) config('wayne-ui.environment.ribbon', true) && ! self::isProduction();
    }

    /**
     * The ribbon's text.
     *
     * A per-environment override is looked up first, then a template applied to
     * the environment name, so an application only writes a label when the
     * default reads badly.
     */
    public static function label(): string
    {
        $name = self::name() ?? 'unknown';

        $labels = (array) config('wayne-ui.environment.labels', []);

        if (isset($labels[$name]) && is_string($labels[$name]) && $labels[$name] !== '') {
            return $labels[$name];
        }

        $template = (string) config('wayne-ui.environment.label', ':environment. Data here is not real');

        return str_replace(':environment', ucfirst($name), $template);
    }
}
