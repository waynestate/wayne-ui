<?php

declare(strict_types=1);

/**
 * The application bar, for pages that write their own <html> and only
 * want the chrome.
 *
 * @see _partials.php for the convention this follows and why it is this thin.
 */

require_once __DIR__.'/_partials.php';

echo wsu_app_bar(wsu_partial_options($wsu ?? null));
