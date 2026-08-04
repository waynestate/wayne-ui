#!/usr/bin/env php
<?php

declare(strict_types=1);

/*
|--------------------------------------------------------------------------
| Render the Blade tab, with a real Blade compiler
|--------------------------------------------------------------------------
|
| The alternative was to transcribe what the Blade components emit into the
| gallery source and keep it in step by hand. That is the thing this project
| has decided repeatedly not to do: a transcription records what a component
| did on the day it was typed out, and cannot notice the component changing.
|
| So the site boots the package the way a consumer receives it, through
| Testbench with only WayneUiServiceProvider registered, and renders each
| sample. Nothing is published first. If a sample only renders because a config
| file was published, the package does not work on a fresh `composer require`,
| which is precisely the 1.x defect that made config('wayne-ui.*') return null.
|
| Reads  {"samples": [{"slug": ..., "blade": ..., "data": {...}}]} on stdin.
| Writes {"rendered": {"slug": "<html>"}, "errors": {"slug": "message"}}.
| Exits 1 only if it could not boot at all; a per-sample failure is reported
| in `errors` so the Node side can name every broken sample at once rather
| than one per run.
*/

$root = dirname(__DIR__, 3);
$autoload = $root.'/vendor/autoload.php';

if (! is_file($autoload)) {
    fwrite(STDERR, "composer install has not been run: {$autoload} is missing\n");
    exit(1);
}

require $autoload;

use Illuminate\Support\Facades\Blade;
use Illuminate\Support\MessageBag;
use Orchestra\Testbench\Foundation\Application;
use WSU\WayneUi\WayneUiServiceProvider;

/**
 * JSON has no MessageBag.
 *
 * The error components take Laravel's validation bag, which is the shape a
 * consumer actually has in a view. A sample cannot send one over stdin, so a
 * plain field-to-message map named `errors` is rebuilt into the real object
 * here. This is the only type coercion in this file, and it exists so the
 * Blade sample can render its populated state rather than only its empty one.
 */
function hydrate(array $data): array
{
    if (isset($data['errors']) && is_array($data['errors'])) {
        $data['errors'] = new MessageBag($data['errors']);
    }

    return $data;
}

$input = json_decode((string) stream_get_contents(STDIN), true, 512, JSON_THROW_ON_ERROR);

Application::create(
    basePath: $root.'/vendor/orchestra/testbench-core/laravel',
    options: ['extra' => ['providers' => [WayneUiServiceProvider::class]]],
);

$rendered = [];
$errors = [];

foreach ($input['samples'] as $sample) {
    try {
        $rendered[$sample['slug']] = (string) Blade::render(
            $sample['blade'],
            hydrate($sample['data'] ?? []),
        );
    } catch (Throwable $e) {
        // Blade wraps a component error in a ViewException whose message
        // repeats the compiled path; the previous exception is the useful one.
        $cause = $e->getPrevious() ?? $e;
        $errors[$sample['slug']] = get_class($cause).': '.$cause->getMessage();
    }
}

echo json_encode(['rendered' => $rendered, 'errors' => $errors], JSON_THROW_ON_ERROR);
