<?php

declare(strict_types=1);

/**
 * The inline, synchronous, pre-paint theme snippet. Belongs in <head>,
 * before the stylesheet has had a chance to paint the wrong theme.
 *
 * @see _partials.php for the convention this follows and why it is this thin.
 */

require_once __DIR__.'/_partials.php';

echo wsu_theme_script();
