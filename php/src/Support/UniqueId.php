<?php

declare(strict_types=1);

namespace WSU\WayneUi\Support;

/**
 * A copy of a base id guaranteed not to collide with one already handed out
 * by this instance.
 *
 * Two tables captioned "Open sections" derive the same id from the same
 * slug, and so do two cards titled "Details", and so do two options in one
 * radio group whose values slug the same. Every one of those is an
 * `aria-labelledby` or a `for` resolving to the wrong element rather than a
 * missing one, which is harder to notice than markup that is simply absent.
 *
 * WHY THIS IS A `scoped` CONTAINER BINDING AND NOT A STATIC PROPERTY
 * ---------------------------------------------------------------------------
 * A static property is process state, not request state, and a worker that
 * outlives one request (Octane, RoadRunner, Swoole) would carry the first
 * request's ids into the second: the very defect Breadcrumbs shipped in 1.x,
 * fixed there the same way. Binding this as `scoped` in
 * WSU\WayneUi\WayneUiServiceProvider gives every request its own instance,
 * flushed automatically between requests, with no reset a caller has to
 * remember to call.
 *
 * Mirrors wsu_unique_id() in php/standalone/wayne-ui.php, which solves the
 * same problem for the framework-free path. That file has no container to
 * hand it a per-request instance, so it keeps one static array instead and
 * clears it explicitly through wsu_reset(), for the reason explained there.
 */
final class UniqueId
{
    /** @var array<string, int> */
    private array $seen = [];

    /**
     * $base itself the first time it is asked for, `$base-2`, `$base-3`, …
     * on every ask after that.
     */
    public function for(string $base): string
    {
        if (! isset($this->seen[$base])) {
            $this->seen[$base] = 1;

            return $base;
        }

        $this->seen[$base]++;

        return $base.'-'.$this->seen[$base];
    }
}
