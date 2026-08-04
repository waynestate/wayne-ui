<?php

declare(strict_types=1);

/**
 * The includable-partial path.
 * =============================================================================
 *
 * Some people would rather write
 *
 *     <?php $wsu = ['app_name' => 'Course Registration']; ?>
 *     <?php include WSU_TEMPLATES.'/shell-start.php'; ?>
 *
 * than
 *
 *     <?= wsu_shell_start(['app_name' => 'Course Registration']) ?>
 *
 * and there is nothing wrong with that. It is how the applications this file
 * exists for are already written, and asking a maintainer to restructure a
 * fifteen-year-old page around a different calling convention is exactly the
 * kind of ask that made 1.x adoption stop where it did.
 *
 * WHY EVERY PARTIAL IN THIS DIRECTORY IS THREE LINES
 * -----------------------------------------------------------------------------
 * Each one requires wayne-ui.php and echoes the corresponding function. None of
 * them contains any markup. There is therefore exactly one implementation of
 * every component, and the include path and the function path cannot drift into
 * emitting different HTML. They would: the day someone fixes an ARIA bug in one
 * of two copies is the day the two copies start disagreeing.
 * That is the same defect as 1.x's frozen masthead, in miniature.
 *
 * CONVENTION
 * -----------------------------------------------------------------------------
 * Every partial reads an optional `$wsu` array from the including scope and
 * passes it straight through as per-call options. Anything set earlier with
 * wsu_configure() still applies; `$wsu` only overrides.
 *
 *     $wsu = ['variant' => 'expandable'];
 *     include __DIR__.'/vendor/wayne-ui/templates/app-search.php';
 *
 * This file is not a partial. It is the note explaining the others, plus the one
 * helper they share.
 */

require_once __DIR__.'/../wayne-ui.php';

/**
 * The options a partial was given, if any.
 *
 * `$wsu` is read out of the caller's scope by each partial and handed here.
 * Anything that is not an array is ignored rather than fatalled on: a page that
 * happens to already have a `$wsu` variable meaning something else should render
 * with defaults, not die.
 *
 * @return array<string, mixed>
 */
function wsu_partial_options(mixed $wsu): array
{
    return is_array($wsu) ? $wsu : [];
}
