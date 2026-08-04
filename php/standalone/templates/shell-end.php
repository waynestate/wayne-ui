<?php

declare(strict_types=1);

/**
 * Closes the document: </main> through </html>, with the footer the
 * template calls for. It takes no options: it uses the ones shell-start.php
 * already stored, so the two halves cannot disagree about the template.
 *
 * @see _partials.php for the convention this follows and why it is this thin.
 */

require_once __DIR__.'/_partials.php';

echo wsu_shell_end();
