<?php

declare(strict_types=1);

/**
 * The compact application footer, used by the internal template.
 *
 * @see _partials.php for the convention this follows and why it is this thin.
 */

require_once __DIR__.'/_partials.php';

echo wsu_footer(wsu_partial_options($wsu ?? null));
