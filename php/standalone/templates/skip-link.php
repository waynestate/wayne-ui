<?php

declare(strict_types=1);

/**
 * WCAG 2.4.1 bypass block. Must be the first thing in <body>.
 *
 * @see _partials.php for the convention this follows and why it is this thin.
 */

require_once __DIR__.'/_partials.php';

echo wsu_skip_link();
