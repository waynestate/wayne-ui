<?php

declare(strict_types=1);

namespace WSU\WayneUi;

use Illuminate\Contracts\Support\Htmlable;
use Illuminate\Support\HtmlString;

/**
 * The breadcrumb trail, the page heading and the document title for one request.
 *
 * WHY this is an instance rather than a bag of statics
 * ---------------------------------------------------------------------------
 * WayneUI 1.x held every one of these in `protected static` properties on the
 * class itself. Three things follow from that, all of them bad:
 *
 *   1. State outlives the request. Under `php artisan serve` or PHP-FPM that is
 *      invisible, because the process dies afterwards. Under Octane, Swoole or
 *      RoadRunner the class stays loaded, so request two inherits request one's
 *      crumbs and, worse, request one's page title. Nothing in 1.x could
 *      clear them, because nothing ever thought to.
 *   2. Tests cannot isolate. Every test in a suite shares the trail, so the
 *      order the tests happen to run in changes their results.
 *   3. It cannot be swapped, decorated or faked, because there is no object.
 *
 * Registering this as a container `scoped` binding fixes all three: one
 * instance per request, resolved through the container, and flushed by Octane
 * between requests without the package having to know Octane exists.
 *
 * WHY rendering does not consume the trail
 * ---------------------------------------------------------------------------
 * 1.x's breadcrumb view ran `array_shift($crumbs)` to peel off the first crumb
 * for special treatment, mutating the very array it had been handed. Because
 * that array was the static property, rendering the trail destroyed it, so a
 * layout that showed breadcrumbs in two places, or any code that re-rendered a
 * view, got a trail that shrank each time. Everything here is read-only at
 * render time: {@see all()} builds a fresh list and {@see render()} is
 * idempotent by construction.
 */
class Breadcrumbs
{
    /**
     * The trail, in order, root first.
     *
     * @var list<Crumb>
     */
    protected array $crumbs = [];

    /**
     * Explicit document title base, if the developer set one.
     */
    protected ?string $title = null;

    /**
     * Explicit document subtitle, if the developer set one.
     */
    protected ?string $subtitle = null;

    /**
     * Explicit `<h1>` text, if the developer set one.
     */
    protected ?string $heading = null;

    /**
     * Explicit page sub-heading, if the developer set one.
     */
    protected ?string $subheading = null;

    /* --------------------------------------------------------------- trail */

    /**
     * Append a crumb.
     *
     * The signature is `(label, url, icon)` rather than 1.x's `(name, icon,
     * url)`. Nearly every crumb has a URL and hardly any have an icon, so the
     * common argument comes first and the rare one can be skipped without
     * passing a placeholder null.
     */
    public function push(string $label, ?string $url = null, ?string $icon = null): static
    {
        return $this->add(new Crumb($label, $url, $icon));
    }

    /**
     * Append an already-built crumb.
     */
    public function add(Crumb $crumb): static
    {
        $this->crumbs[] = $crumb;

        return $this;
    }

    /**
     * Append a crumb and use its label as the page heading.
     *
     * Convenience for the overwhelmingly common case where the last crumb and
     * the `<h1>` say the same thing, so the developer does not write it twice
     * and cannot let the two drift apart.
     */
    public function pushAsHeading(string $label, ?string $url = null, ?string $icon = null): static
    {
        $this->setHeading($label);

        return $this->push($label, $url, $icon);
    }

    /**
     * Remove and return the last crumb, if there is one.
     */
    public function pop(): ?Crumb
    {
        return array_pop($this->crumbs);
    }

    /**
     * Discard the whole trail and every title override.
     *
     * Mostly useful in tests and in long-running workers; a normal request
     * never needs it, because a normal request gets a fresh instance.
     */
    public function clear(): static
    {
        $this->crumbs = [];
        $this->title = null;
        $this->subtitle = null;
        $this->heading = null;
        $this->subheading = null;

        return $this;
    }

    /**
     * The trail, with the final crumb flagged as the current page.
     *
     * WHY the flag is applied here rather than stored: the "current" crumb is a
     * function of position, not of the crumb itself. Pushing another crumb has
     * to move the flag, and the only way to guarantee that without a mutation
     * pass is to derive it on read. Nothing stored is modified.
     *
     * @return list<Crumb>
     */
    public function all(): array
    {
        $last = count($this->crumbs) - 1;

        return array_map(
            fn (Crumb $crumb, int $index): Crumb => $crumb->asCurrent($index === $last),
            $this->crumbs,
            array_keys($this->crumbs),
        );
    }

    /**
     * The trail exactly as pushed, without the derived `current` flag.
     *
     * @return list<Crumb>
     */
    public function raw(): array
    {
        return $this->crumbs;
    }

    /**
     * The last crumb pushed, if any.
     */
    public function last(): ?Crumb
    {
        return $this->crumbs === [] ? null : $this->crumbs[count($this->crumbs) - 1];
    }

    public function isEmpty(): bool
    {
        return $this->crumbs === [];
    }

    public function isNotEmpty(): bool
    {
        return ! $this->isEmpty();
    }

    public function count(): int
    {
        return count($this->crumbs);
    }

    /**
     * The trail as plain arrays, for Inertia props or a JSON response.
     *
     * @return list<array{label: string, url: string|null, icon: string|null, current: bool}>
     */
    public function toArray(): array
    {
        return array_map(fn (Crumb $crumb): array => $crumb->toArray(), $this->all());
    }

    /* --------------------------------------------------------------- title */

    /**
     * Set the document title base: the part before the subtitle.
     */
    public function setTitle(?string $title): static
    {
        $this->title = $this->normalise($title);

        return $this;
    }

    /**
     * Set the document subtitle: the part after the separator.
     */
    public function setSubtitle(?string $subtitle): static
    {
        $this->subtitle = $this->normalise($subtitle);

        return $this;
    }

    /**
     * The title base: what the developer set, else the configured default,
     * else the application name.
     *
     * THIS IS THE 1.x BUG, FIXED.
     *
     * 1.x wrote:
     *
     *     return (!empty(static::$title) ? static::$subTitle : config('wayne-ui.app-title'))
     *            . static::getSubTitle();
     *
     * Read the ternary: when `$title` *is* set it returns `$subTitle`, the
     * wrong property, and when it is not set it returns the config default.
     * So `setTitle()` never once produced the title it was given. Calling it
     * either printed the subtitle twice (once from the ternary, once from the
     * concatenated `getSubTitle()`) or, if no subtitle had been set, printed
     * nothing at all but the subtitle suffix. The only way to get a custom
     * title in 1.x was to publish the config and edit `app-title`.
     *
     * There is no ternary here at all: the value that was set is the value that
     * comes back.
     */
    public function getTitleBase(): string
    {
        if ($this->title !== null) {
            return $this->title;
        }

        $configured = $this->normalise(config('wayne-ui.title'));

        return $configured ?? $this->appName();
    }

    /**
     * The subtitle: what the developer set, else the label of the last crumb.
     *
     * Returns null when there is nothing sensible to show, so callers can tell
     * "no subtitle" apart from "an empty one": 1.x returned a pre-concatenated
     * `': Foo'` string, which meant the separator was baked into the value and
     * could not be configured or omitted.
     */
    public function getSubtitle(): ?string
    {
        return $this->subtitle ?? $this->last()?->label;
    }

    /**
     * The full document title, for `<title>`.
     *
     * The subtitle is dropped when it merely repeats the base, because
     * "Course Registration, Course Registration" helps nobody and is a real
     * annoyance in a tab strip and in a screen reader's window list.
     */
    public function getTitle(): string
    {
        $base = $this->getTitleBase();
        $subtitle = $this->getSubtitle();

        if ($subtitle === null || $subtitle === $base) {
            return $base;
        }

        $separator = (string) config('wayne-ui.title_separator', ' | ');

        return $base.$separator.$subtitle;
    }

    /* ------------------------------------------------------------- heading */

    public function setHeading(?string $heading): static
    {
        $this->heading = $this->normalise($heading);

        return $this;
    }

    public function setSubheading(?string $subheading): static
    {
        $this->subheading = $this->normalise($subheading);

        return $this;
    }

    /**
     * The `<h1>`: what the developer set, else the last crumb's label.
     */
    public function getHeading(): ?string
    {
        return $this->heading ?? $this->last()?->label;
    }

    /**
     * The sub-heading, suppressed when it would only repeat the heading.
     */
    public function getSubheading(): ?string
    {
        if ($this->subheading === null) {
            return null;
        }

        return $this->subheading === $this->getHeading() ? null : $this->subheading;
    }

    /**
     * The application's display name.
     *
     * 1.x substituted a jokey placeholder when `config('app.name')` was still
     * the Laravel default, which meant a misconfigured production application
     * shipped "Awesome WSU App (set in config/app.php -> name)" in its title
     * bar. The configured name is used as-is; telling the developer off belongs
     * in the install command, not in every page's `<title>`.
     */
    public function appName(): string
    {
        return $this->normalise(config('wayne-ui.app_name'))
            ?? $this->normalise(config('app.name'))
            ?? 'Wayne State University';
    }

    /* -------------------------------------------------------------- render */

    /**
     * Render the trail as HTML.
     *
     * Idempotent: it reads {@see all()}, which builds a new list every call and
     * never touches the stored crumbs. Calling this twice, in a layout and
     * again in a partial, say, produces the same markup both times, which is
     * precisely what 1.x could not do.
     *
     * Returns an empty {@see HtmlString} rather than `''` so callers can always
     * treat the result as {@see Htmlable} without a type check.
     */
    public function render(): Htmlable
    {
        if ($this->isEmpty()) {
            return new HtmlString('');
        }

        return new HtmlString(
            (string) view('wayne-ui::components.breadcrumbs', ['crumbs' => $this->all()])->render()
        );
    }

    /**
     * Trim and discard empty strings, so `setTitle('')` means "unset" rather
     * than "print nothing where the title should be".
     */
    protected function normalise(mixed $value): ?string
    {
        if ($value === null) {
            return null;
        }

        $value = trim((string) $value);

        return $value === '' ? null : $value;
    }
}
