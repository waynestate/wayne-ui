<?php

declare(strict_types=1);

/**
 * The breadcrumb trail. Reads the `breadcrumbs` option unless `$wsu` is a
 * list of crumbs in its own right.
 *
 * @see _partials.php for the convention this follows and why it is this thin.
 */

require_once __DIR__.'/_partials.php';

$wsu_crumbs = $wsu ?? null;
echo wsu_breadcrumbs(is_array($wsu_crumbs) && array_is_list($wsu_crumbs) ? $wsu_crumbs : null);
