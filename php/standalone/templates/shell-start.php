<?php

declare(strict_types=1);

/**
 * Opens the document: <html> through the breadcrumbs and page header.
 *
 * Everything the page itself writes goes between this include and shell-end.php.
 *
 * @see _partials.php for the convention this follows and why it is this thin.
 */

require_once __DIR__.'/_partials.php';

echo wsu_shell_start(wsu_partial_options($wsu ?? null));
