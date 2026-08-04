<?php

declare(strict_types=1);

namespace WSU\WayneUi\Console;

use Illuminate\Console\Command;
use Illuminate\Filesystem\Filesystem;
use Illuminate\Support\Str;
use Inertia\Inertia;
use InvalidArgumentException;

use function Laravel\Prompts\confirm;
use function Laravel\Prompts\select;

/**
 * `php artisan wayne-ui:install`
 *
 * WHY an install command
 * ---------------------------------------------------------------------------
 * WayneUI 1.x's README asked the developer to run four `vendor:publish`
 * commands with the right tags in the right order, add a stylesheet link, and
 * remember which of `use-wsu-header` and `show-user-info` had to agree with
 * which. Every step was skippable and none of them failed loudly, so the
 * common outcome was a half-installed package that rendered a mostly-correct
 * page and an unexplained blank where the header should be.
 *
 * This command asks two questions it cannot answer by looking: daisyUI or
 * shadcn-vue, internal or public. It infers everything else, and prints what
 * it did.
 *
 * It is deliberately safe to run twice: every write is either idempotent or
 * asks before overwriting.
 */
class InstallCommand extends Command
{
    protected $signature = 'wayne-ui:install
        {--stack= : blade or inertia. Detected when omitted.}
        {--ui= : none, daisyui or shadcn.}
        {--template= : internal or public.}
        {--force : Overwrite files that already exist.}';

    protected $description = 'Install the Wayne State University design system into this application';

    public function __construct(protected Filesystem $files)
    {
        parent::__construct();
    }

    public function handle(): int
    {
        $this->components->info('Installing WayneUI.');

        // Validate every option before touching the filesystem. An installer
        // that publishes half its files and then rejects an argument leaves the
        // application in a state neither it nor the developer can describe.
        try {
            $stack = $this->resolveStack();
            $ui = $this->resolveUi($stack);
            $template = $this->resolveTemplate();
        } catch (InvalidArgumentException $e) {
            $this->components->error($e->getMessage());

            return self::FAILURE;
        }

        $this->components->twoColumnDetail('Stack', $stack);
        $this->components->twoColumnDetail('Component library', $ui);
        $this->components->twoColumnDetail('Template', $template);

        $this->publishConfiguration();
        $this->publishAssets($stack);

        if ($stack === 'inertia') {
            $this->publishVue();
        }

        $this->wireStyles($ui, $stack);
        $this->warnAboutApplicationName();

        $this->newLine();
        $this->components->info('WayneUI installed.');
        $this->line('  Next: wrap a page in <x-wsu::app-shell> and run your dev server.');

        if ($stack === 'inertia') {
            $this->line("  Add the 'wayne-ui' middleware to your web group to share the chrome's props.");
        }

        return self::SUCCESS;
    }

    /* ------------------------------------------------------------ questions */

    /**
     * Blade or Inertia.
     *
     * Detected rather than asked, because the answer is already written down in
     * the application: `inertiajs/inertia-laravel` is either installed or it is
     * not. Asking a question whose answer is on disk is how installers end up
     * configuring an application to be something it isn't.
     */
    protected function resolveStack(): string
    {
        $option = $this->option('stack');

        if (is_string($option) && $option !== '') {
            return $this->assertOneOf($option, ['blade', 'inertia'], 'stack');
        }

        return $this->hasInertia() ? 'inertia' : 'blade';
    }

    /**
     * daisyUI, shadcn-vue, or neither.
     *
     * This one genuinely cannot be inferred: an application with Tailwind may
     * intend either, and plenty want neither. Both are adapters over the same
     * `--wsu-*` semantic tokens, so the choice changes which stylesheet is
     * imported and nothing else: no component is forked per library.
     */
    protected function resolveUi(string $stack): string
    {
        $option = $this->option('ui');

        if (is_string($option) && $option !== '') {
            return $this->assertOneOf($option, ['none', 'daisyui', 'shadcn'], 'ui');
        }

        if (! $this->input->isInteractive()) {
            return 'none';
        }

        $options = [
            'none' => 'None: just the WayneUI stylesheet (no build step required)',
            'daisyui' => 'daisyUI: Tailwind classes, no JS pipeline needed',
        ];

        // shadcn-vue is Vue-only. Offering it to a Blade application would be
        // offering a choice that cannot work.
        if ($stack === 'inertia') {
            $options['shadcn'] = 'shadcn-vue: copy-in components, needs Vite';
        }

        return select(
            label: 'Which component library should WayneUI adapt to?',
            options: $options,
            default: 'none',
        );
    }

    protected function resolveTemplate(): string
    {
        $option = $this->option('template');

        if (is_string($option) && $option !== '') {
            return $this->assertOneOf($option, ['internal', 'public'], 'template');
        }

        if (! $this->input->isInteractive()) {
            return (string) config('wayne-ui.template', 'internal');
        }

        return select(
            label: 'Who can reach this application?',
            options: [
                'internal' => 'Internal: behind AccessID. One compact bar.',
                'public' => 'Public: official wayne.edu header and footer.',
            ],
            default: (string) config('wayne-ui.template', 'internal'),
        );
    }

    /* ------------------------------------------------------------- actions */

    protected function publishConfiguration(): void
    {
        $this->callSilently('vendor:publish', array_filter([
            '--tag' => 'wayne-ui-config',
            '--force' => $this->option('force') ? true : null,
        ]));

        $this->components->task('Published config/wayne-ui.php');
    }

    protected function publishAssets(string $stack): void
    {
        $this->callSilently('vendor:publish', array_filter([
            '--tag' => 'wayne-ui-assets',
            '--force' => $this->option('force') ? true : null,
        ]));

        $this->components->task('Published public/vendor/wayne-ui');
    }

    protected function publishVue(): void
    {
        $this->callSilently('vendor:publish', array_filter([
            '--tag' => 'wayne-ui-vue',
            '--force' => $this->option('force') ? true : null,
        ]));

        $this->components->task('Published resources/js/wayne-ui');
    }

    /**
     * Point the application's stylesheet at WayneUI.
     *
     * WHY append rather than replace: `resources/css/app.css` belongs to the
     * application. An installer that overwrites it destroys work, and one that
     * refuses to touch it leaves the developer to guess the import order. So
     * the imports are appended, once, and only if they are not already there.
     */
    protected function wireStyles(string $ui, string $stack): void
    {
        if (! $this->usesVite()) {
            $this->components->warn(
                'No vite.config.js found: link public/vendor/wayne-ui/wayne-ui.css from your layout instead.'
            );

            return;
        }

        $path = base_path('resources/css/app.css');

        if (! $this->files->exists($path)) {
            $this->components->warn('resources/css/app.css not found: skipped stylesheet wiring.');

            return;
        }

        $imports = ['@import "@waynestate/wayne-ui-css";'];

        // The adapters are separate imports and are NOT pulled in by the main
        // stylesheet: importing a daisyUI theme registration into a project
        // without daisyUI installed is a build error, not a no-op.
        $imports[] = match ($ui) {
            'daisyui' => '@import "@waynestate/wayne-ui-css/daisy";',
            'shadcn' => '@import "@waynestate/wayne-ui-css/shadcn";',
            default => null,
        };

        $existing = (string) $this->files->get($path);
        $missing = array_values(array_filter(
            array_filter($imports),
            static fn (string $import): bool => ! str_contains($existing, $import)
        ));

        if ($missing === []) {
            $this->components->task('resources/css/app.css already imports WayneUI');
        } else {
            $this->files->put(
                $path,
                rtrim($existing)."\n\n/* WayneUI */\n".implode("\n", $missing)."\n"
            );

            $this->components->task('Wired WayneUI into resources/css/app.css');
        }

        $this->enableViteInConfig();
        $this->reportPackages($ui, $stack);
    }

    /**
     * Flip `wayne-ui.vite.enabled` in the published config, so the shell emits
     * `@vite(...)` rather than plain tags. Done by rewriting the one line
     * rather than re-serialising the file, so the comments survive.
     */
    protected function enableViteInConfig(): void
    {
        $path = config_path('wayne-ui.php');

        if (! $this->files->exists($path)) {
            return;
        }

        $contents = (string) $this->files->get($path);

        $updated = preg_replace(
            "/('enabled'\s*=>\s*)false(,\s*\n\s*'entries')/",
            '$1true$2',
            $contents,
            1
        );

        if (is_string($updated) && $updated !== $contents) {
            $this->files->put($path, $updated);
            $this->components->task('Enabled the Vite asset strategy');
        }
    }

    /**
     * Tell the developer what to install rather than shelling out to a package
     * manager. Which one they use is their business, and running the wrong one
     * writes a lockfile they then have to revert.
     */
    protected function reportPackages(string $ui, string $stack): void
    {
        $packages = ['@waynestate/wayne-ui-css'];

        if ($stack === 'inertia') {
            $packages[] = '@waynestate/wayne-ui-vue';
        }

        if ($ui === 'daisyui') {
            $packages[] = 'daisyui';
        }

        $this->newLine();
        $this->line('  Install the front-end packages:');
        $this->line('    <fg=gray>npm install -D '.implode(' ', $packages).'</>');
    }

    /**
     * 1.x substituted a joke string into the browser tab when `app.name` was
     * still "Laravel", which meant the reminder shipped to production. The
     * reminder belongs here, once, where a human is reading the output.
     */
    protected function warnAboutApplicationName(): void
    {
        if (config('app.name') === 'Laravel') {
            $this->components->warn(
                'config/app.php still says "Laravel": set it, or the WSU bar will say it too.'
            );
        }
    }

    /* ------------------------------------------------------------ detection */

    protected function hasInertia(): bool
    {
        return class_exists(Inertia::class);
    }

    protected function usesVite(): bool
    {
        return $this->files->exists(base_path('vite.config.js'))
            || $this->files->exists(base_path('vite.config.ts'));
    }

    /**
     * @param  list<string>  $allowed
     */
    protected function assertOneOf(string $value, array $allowed, string $option): string
    {
        $value = Str::lower(trim($value));

        if (! in_array($value, $allowed, true)) {
            throw new InvalidArgumentException(
                "--{$option} must be one of: ".implode(', ', $allowed)."; got \"{$value}\"."
            );
        }

        return $value;
    }

    /**
     * Ask before clobbering. Present so `--force` is never the only way to
     * re-run the command.
     */
    protected function confirmOverwrite(string $path): bool
    {
        if ($this->option('force') || ! $this->files->exists($path)) {
            return true;
        }

        if (! $this->input->isInteractive()) {
            return false;
        }

        return confirm(label: "{$path} exists. Overwrite it?", default: false);
    }
}
