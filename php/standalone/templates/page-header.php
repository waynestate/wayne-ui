<?php

declare(strict_types=1);

/**
 * The page's <h1> block, its subtitle and its actions.
 *
 * @see _partials.php for the convention this follows and why it is this thin.
 */

require_once __DIR__.'/_partials.php';

echo wsu_page_header(wsu_partial_options($wsu ?? null));
