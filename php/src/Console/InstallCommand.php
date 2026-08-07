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
        $this->persistTemplate($template);
        $this->publishAssets($stack);
        $this->wireStyles($ui, $stack, $template);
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

    /**
     * Write the chosen template into the published config.
     *
     * THE DEFECT THIS CLOSES: `--template=public` was resolved, printed back as
     * "Template ... public", used to pick the stylesheet import, and then never
     * written anywhere the application reads at render time. The published
     * config always shipped `env('WAYNE_UI_TEMPLATE', 'internal')`, no `.env`
     * entry was written, and the guide's own first page rendered the compact
     * internal bar instead of the official masthead. The command told the
     * developer it had done a thing it had not, which is the same class of
     * defect as the unpublished assets in 2.0.1 and the unwired official
     * import in 2.0.3: printing DONE is not doing.
     *
     * The published file's DEFAULT is rewritten rather than `.env` appended,
     * so `WAYNE_UI_TEMPLATE` still overrides per environment, version control
     * shows the choice in a reviewable file rather than a local one, and
     * running the installer twice stays idempotent.
     */
    protected function persistTemplate(string $template): void
    {
        $path = config_path('wayne-ui.php');

        if (! $this->files->exists($path)) {
            return;
        }

        $config = (string) $this->files->get($path);
        $updated = preg_replace(
            "/'template' => env\('WAYNE_UI_TEMPLATE', '(?:internal|public)'\)/",
            "'template' => env('WAYNE_UI_TEMPLATE', '{$template}')",
            $config,
            1,
        );

        if ($updated === null || $updated === $config) {
            if (! str_contains($config, "'{$template}'")) {
                $this->components->warn(
                    'config/wayne-ui.php was published but its template default could not be '
                    ."updated. Set it to '{$template}' yourself, or the app shell will render "
                    .'the other template.'
                );
            }

            return;
        }

        $this->files->put($path, $updated);
        $this->components->task("Set the template default to {$template} in config/wayne-ui.php");
    }

    protected function publishConfiguration(): void
    {
        $this->callSilently('vendor:publish', array_filter([
            '--tag' => 'wayne-ui-config',
            '--force' => $this->option('force') ? true : null,
        ]));

        $this->components->task('Published config/wayne-ui.php');
    }

    /**
     * WHY this checks the filesystem rather than trusting `vendor:publish`'s
     * own exit code: `vendor:publish --tag=wayne-ui-assets` prints "No
     * publishable resources for tag" and exits 0 when the tag was never
     * registered, which is exactly what happened for every Composer install of
     * this package until the assets moved inside php/. This command used to
     * print "Published public/vendor/wayne-ui .......... DONE" regardless, so
     * a reader had no reason to doubt it while every icon and mark 404'd. See
     * qa/claims/install-laravel-blade.md. A silent success is what let that
     * survive, so this step now looks at what actually landed on disk before
     * it says so.
     */
    protected function publishAssets(string $stack): void
    {
        $this->callSilently('vendor:publish', array_filter([
            '--tag' => 'wayne-ui-assets',
            '--force' => $this->option('force') ? true : null,
        ]));

        if ($this->files->exists(public_path('vendor/wayne-ui/wayne-ui.css'))) {
            $this->components->task('Published public/vendor/wayne-ui');

            return;
        }

        $this->components->warn(
            'public/vendor/wayne-ui was not published: no built assets were found in the '
            .'installed package. Point config(\'wayne-ui.assets\') at the CDN instead; '
            .'see the "Assets" section of the guide.'
        );
    }

    /**
     * Point the application's stylesheet at WayneUI.
     *
     * WHY inserted rather than replaced: `resources/css/app.css` belongs to the
     * application. An installer that overwrites it destroys work, and one that
     * refuses to touch it leaves the developer to guess the import order. So
     * the imports are added once, and only if they are not already there.
     *
     * WHY inserted after the leading `@import`/`@charset` run rather than
     * appended at the end, which is what this used to do: CSS requires
     * `@import` to precede every other statement except `@charset` and an
     * empty `@layer`. A real application's `app.css` already has Tailwind
     * directives and rules in it by the time this command runs, every scaffold
     * checked did, so an import appended at the end was not a stray
     * declaration, it was invalid CSS. Vite's PostCSS pipeline drops an
     * invalid `@import` silently rather than failing the build, so the command
     * printed "Wired WayneUI into resources/css/app.css .......... DONE" and
     * the entire WayneUI stylesheet was absent from the built output, with
     * nothing anywhere saying so. See qa/claims/install-vue-inertia.md, which
     * measured it by byte count and by grepping the built CSS for `wsu-`
     * classes rather than by reading the source.
     */
    protected function wireStyles(string $ui, string $stack, string $template): void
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

        // The official wayne.edu masthead and footer render through the
        // /official adapter, and the styles that sit them next to WayneUI
        // layout live in that separate import. Without it the official chrome
        // renders as raw unstyled markup: no console error, no failed request,
        // because nothing is missing as far as the browser is concerned.
        //
        // This import used to be conditional on --template=public at install
        // time. Live acceptance testing of 2.0.6 found that the template is not
        // an install-time-only decision: config/wayne-ui.php reads it from
        // env('WAYNE_UI_TEMPLATE', ...), the Blade guide documents a per-page
        // override with <x-wsu::app-shell template="public">, and the Inertia
        // guide documents a per-request override through the
        // wayneUi.app.template prop. Both overrides broke silently on an
        // application installed with the internal template: the official
        // masthead rendered with raw black text and an oversized shield SVG,
        // and nothing anywhere said why. Because the template is read from env
        // and can be overridden per page, the stylesheet has to be ready for it
        // at any point, not only when the installer happened to be told
        // "public". So the import is unconditional now: every install that
        // wires the stylesheet gets it, public and internal alike. The cost is
        // 10.2 kB of CSS that is inert unless official-chrome markup is on the
        // page.
        $imports[] = '@import "@waynestate/wayne-ui-css/official";';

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
            $this->files->put($path, $this->insertLeadingImports($existing, $missing));

            $this->components->task('Wired WayneUI into resources/css/app.css');
        }

        $this->enableViteInConfig();
        $this->reportPackages($ui, $stack);
    }

    /**
     * Insert `@import` statements right after a stylesheet's existing leading
     * run of `@charset` and `@import` statements, never after anything else.
     *
     * WHY after the existing imports rather than as the very first line: this
     * package's own daisyUI and shadcn adapter usage examples, and Tailwind's
     * own, both show `@import "tailwindcss";` before
     * `@import "@waynestate/wayne-ui-css";`. Landing ahead of it would still
     * be valid CSS, several leading `@import` statements may appear in either
     * order, but it would contradict every example this project ships.
     *
     * Comments and blank lines between statements do not end the leading run;
     * the first rule, `@theme` block, `@plugin`, or anything else that is not
     * `@charset` or `@import` does, and that is where the new imports land,
     * which is also always position 0 when nothing precedes them at all.
     */
    protected function insertLeadingImports(string $existing, array $imports): string
    {
        $offset = 0;
        $length = strlen($existing);

        if (preg_match('/\G@charset\s+[^;]*;/i', $existing, $match, 0, $offset)) {
            $offset += strlen($match[0]);
        }

        while ($offset < $length) {
            if (preg_match('/\G\s+/', $existing, $match, 0, $offset)) {
                $offset += strlen($match[0]);
            }

            if (preg_match('#\G/\*.*?\*/#s', $existing, $match, 0, $offset)) {
                $offset += strlen($match[0]);

                continue;
            }

            if (preg_match('/\G@import\s+[^;]*;/i', $existing, $match, 0, $offset)) {
                $offset += strlen($match[0]);

                continue;
            }

            break;
        }

        $before = rtrim(substr($existing, 0, $offset));
        $after = ltrim(substr($existing, $offset));

        $block = "/* WayneUI */\n".implode("\n", $imports);

        if ($before === '') {
            return $block."\n\n".$after;
        }

        return $before."\n\n".$block."\n\n".$after;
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
     *
     * WHY not `-D`: these packages are imported by application code and bundled
     * into the production build by Vite, not build-only tooling invoked from the
     * command line. This used to print `npm install -D`, which disagreed with
     * every guide's own worked example, `pnpm add` with no `-D`, and left a
     * reader who ran the printed command with no way to tell which was
     * authoritative. See qa/claims/install-vue-inertia.md.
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
        $this->line('    <fg=gray>npm install '.implode(' ', $packages).'</>');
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
