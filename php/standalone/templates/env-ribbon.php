<?php

declare(strict_types=1);

/**
 * The non-production indicator. Renders nothing in production.
 *
 * @see _partials.php for the convention this follows and why it is this thin.
 */

require_once __DIR__.'/_partials.php';

echo wsu_env_ribbon(wsu_partial_options($wsu ?? null));
