<?php

declare(strict_types=1);

/**
 * The section navigation column, which becomes a drawer on narrow screens.
 * Renders nothing when the `sidebar` option is empty.
 *
 * @see _partials.php for the convention this follows and why it is this thin.
 */

require_once __DIR__.'/_partials.php';

echo wsu_sidebar(wsu_partial_options($wsu ?? null));
