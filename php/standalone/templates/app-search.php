<?php

declare(strict_types=1);

/**
 * The application's own search. Pass ['variant' => 'inline'|'expandable'|'narrow'].
 *
 * @see _partials.php for the convention this follows and why it is this thin.
 */

require_once __DIR__.'/_partials.php';

echo wsu_app_search(wsu_partial_options($wsu ?? null));
