<?php

declare(strict_types=1);

/**
 * The official wayne.edu masthead, for publicly reachable applications.
 * Read from the @waynestate/wsuheader build output, never copied.
 *
 * @see _partials.php for the convention this follows and why it is this thin.
 */

require_once __DIR__.'/_partials.php';

echo wsu_masthead(wsu_partial_options($wsu ?? null));
