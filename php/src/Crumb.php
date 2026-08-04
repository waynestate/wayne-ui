<?php

declare(strict_types=1);

namespace WSU\WayneUi;

use Stringable;

/**
 * A single breadcrumb.
 *
 * WHY a value object rather than the raw array 1.x used
 * ---------------------------------------------------------------------------
 * WayneUI 1.x pushed crumbs with `static::$crumbs[] = func_get_args()`, so a
 * crumb was a list whose meaning was positional and undocumented: `$crumb[0]`
 * was the label, `$crumb[1]` the icon, `$crumb[2]` the URL. Every view had to
 * remember that, and the icon sitting between the label and the URL is exactly
 * the sort of ordering nobody guesses correctly. Naming the parts here means a
 * view reads `$crumb->url` and a typo is a static-analysis error rather than a
 * silently empty `<a href="">`.
 *
 * WHY readonly
 * ---------------------------------------------------------------------------
 * 1.x kept the trail in a mutable static array and `render()` consumed it, so
 * a second render produced a different (shorter) trail: the trail was state,
 * and rendering mutated it. Making the crumb immutable removes half of that
 * problem at the type level: nothing downstream of a push can quietly rewrite a
 * crumb that has already been handed out. `Breadcrumbs` removes the other half
 * by never consuming its own collection.
 *
 * WHY no Illuminate types here
 * ---------------------------------------------------------------------------
 * Laravel is a `suggest`, not a `require`. This class is deliberately plain PHP
 * so the framework-free path can build and serialise a trail too; only the
 * `Breadcrumbs` service above it reaches for `config()` and `view()`.
 */
final readonly class Crumb implements Stringable
{
    /**
     * @param  string  $label  Visible text. Always required: a crumb with no label is not a crumb.
     * @param  string|null  $url  Absolute or relative URL. Null renders as plain text rather than a dead link.
     * @param  string|null  $icon  Icon id from the WayneUI sprite, without the `wsu-` prefix.
     * @param  bool  $current  Marks the crumb as the current page (`aria-current="page"`).
     */
    public function __construct(
        public string $label,
        public ?string $url = null,
        public ?string $icon = null,
        public bool $current = false,
    ) {}

    /**
     * Named constructor, so call sites read as prose at the point of use.
     */
    public static function make(string $label, ?string $url = null, ?string $icon = null, bool $current = false): self
    {
        return new self($label, $url, $icon, $current);
    }

    /**
     * Build a crumb from whatever a view was handed.
     *
     * WHY this is tolerant: a trail can arrive from the Breadcrumbs service (as
     * objects), from a config file or an Inertia prop (as associative arrays),
     * or as a bare label. Making the components accept all three keeps the
     * conversion in one place instead of repeating an `is_array()` check in
     * every template that renders a crumb.
     *
     * @param  self|array<string, mixed>|string  $value
     */
    public static function from(self|array|string $value): self
    {
        if ($value instanceof self) {
            return $value;
        }

        if (is_string($value)) {
            return new self($value);
        }

        return new self(
            label: (string) ($value['label'] ?? $value['name'] ?? $value['title'] ?? ''),
            url: isset($value['url']) ? (string) $value['url'] : null,
            icon: isset($value['icon']) ? (string) $value['icon'] : null,
            current: (bool) ($value['current'] ?? false),
        );
    }

    /**
     * Return a copy marked as the current page.
     *
     * WHY a copy: `Breadcrumbs::all()` needs the last crumb flagged so the view
     * can emit `aria-current="page"`, but flagging it in place would mean the
     * act of rendering changed the stored trail: the 1.x defect in miniature.
     */
    public function asCurrent(bool $current = true): self
    {
        return new self($this->label, $this->url, $this->icon, $current);
    }

    /**
     * Return a copy with a different URL.
     */
    public function withUrl(?string $url): self
    {
        return new self($this->label, $url, $this->icon, $this->current);
    }

    /**
     * @return array{label: string, url: string|null, icon: string|null, current: bool}
     */
    public function toArray(): array
    {
        return [
            'label' => $this->label,
            'url' => $this->url,
            'icon' => $this->icon,
            'current' => $this->current,
        ];
    }

    public function __toString(): string
    {
        return $this->label;
    }
}
