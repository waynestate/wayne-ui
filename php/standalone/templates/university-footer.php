<?php

declare(strict_types=1);

/**
 * The official university footer, paired with the official masthead.
 * A public application that ships one without the other is missing the
 * contact and accessibility information the university has to publish.
 *
 * @see _partials.php for the convention this follows and why it is this thin.
 */

require_once __DIR__.'/_partials.php';

echo wsu_university_footer(wsu_partial_options($wsu ?? null));
