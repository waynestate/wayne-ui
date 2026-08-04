<?php

declare(strict_types=1);

namespace WSU\WayneUi\Tests;

use Illuminate\Support\Facades\Blade;
use Orchestra\Testbench\TestCase as Orchestra;
use WSU\WayneUi\Facades\Breadcrumbs;
use WSU\WayneUi\WayneUiServiceProvider;

/**
 * Boots a minimal Laravel application with only this package's provider.
 *
 * Testbench rather than a full skeleton application, so the tests exercise the
 * package as a consumer would receive it: auto-discovered provider, merged
 * config, namespaced views. In particular nothing here publishes anything -
 * if a test passes only because a config file was published first, the package
 * is not actually working on a fresh `composer require`, which is precisely the
 * 1.x defect that made `config('wayne-ui.*')` return null.
 */
abstract class TestCase extends Orchestra
{
    /**
     * @return array<int, class-string>
     */
    protected function getPackageProviders($app): array
    {
        return [
            WayneUiServiceProvider::class,
        ];
    }

    /**
     * @return array<string, class-string>
     */
    protected function getPackageAliases($app): array
    {
        return [
            'Breadcrumbs' => Breadcrumbs::class,
        ];
    }

    protected function defineEnvironment($app): void
    {
        $app['config']->set('app.name', 'Course Registration');

        // Testbench's default environment is "testing", which the ribbon treats
        // as non-production. Individual tests opt into either state explicitly.
        $app['config']->set('wayne-ui.environment.ribbon', false);

        // The fixture pages, which compose the components into the same page the
        // static templates describe. See MarkupContractTest.
        $app['config']->set('view.paths', array_merge(
            (array) $app['config']->get('view.paths', []),
            [__DIR__.'/Fixtures/views'],
        ));
    }

    /**
     * Render a Blade string against the booted application, unmodified.
     *
     * Testbench already provides blade(); this is the same thing typed, and is
     * what the whitespace-sensitive assertions use.
     */
    protected function raw(string $template, array $data = []): string
    {
        return (string) Blade::render($template, $data);
    }

    /**
     * The same, normalised for assertions.
     *
     * Runs of whitespace collapse to a single space, and whitespace before a
     * closing `>` is removed. Both exist because Blade's `@if` inside a tag
     * necessarily leaves the surrounding whitespace behind. An assertion about
     * markup should not fail over a conditional attribute's indentation.
     */
    protected function render(string $template, array $data = []): string
    {
        $html = (string) preg_replace('/\s+/', ' ', $this->raw($template, $data));

        return trim((string) preg_replace('/\s+>/', '>', $html));
    }

    /**
     * Every distinct `wsu-*` class name present in a blob of HTML.
     *
     * @return list<string>
     */
    protected function classNames(string $html): array
    {
        preg_match_all('/class="([^"]*)"/', $html, $matches);

        $classes = [];

        foreach ($matches[1] as $attribute) {
            foreach (preg_split('/\s+/', trim($attribute)) ?: [] as $class) {
                if (str_starts_with($class, 'wsu-')) {
                    $classes[$class] = true;
                }
            }
        }

        $names = array_keys($classes);
        sort($names);

        return $names;
    }
}
