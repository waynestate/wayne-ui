<?php

declare(strict_types=1);

namespace WSU\WayneUi\Support;

use Illuminate\Support\MessageBag;
use Illuminate\Support\Str;
use Illuminate\Support\ViewErrorBag;

/**
 * Everything a form control needs to know about itself, worked out once.
 *
 * WHY this is a class and not five copies of the same @php block
 * ---------------------------------------------------------------------------
 * Wiring a field up correctly means three ids, two ARIA attributes and one
 * lookup into the error bag, and every one of them has to agree with the
 * others: `aria-describedby` must name elements that actually exist,
 * `aria-invalid` must be present exactly when there is a message, and the
 * `for`/`id` pair must match or the label is not a label at all. Doing that in
 * each of the input, select, textarea, checkbox and radio templates guarantees
 * that four of the five will be subtly wrong within a year.
 *
 * WHY `aria-describedby` and not just a red border
 * ---------------------------------------------------------------------------
 * A red border is colour-only (WCAG 1.4.1) and is not announced at all. WCAG
 * 3.3.1 wants the error identified in text and associated with the field, which
 * is what the describedby wiring does: focus the field, hear the label, the
 * hint, and then the error.
 */
final readonly class FieldState
{
    /**
     * @param  list<string>  $describedBy
     */
    public function __construct(
        public string $name,
        public string $id,
        public ?string $hintId,
        public ?string $errorId,
        public ?string $message,
        public array $describedBy,
        public bool $invalid,
    ) {}

    /**
     * Resolve a control's state.
     *
     * @param  string|null  $error  An explicit message, which wins over the bag.
     * @param  mixed  $errors  The view's `$errors`, when it has one.
     * @param  string  $bag  Which named error bag to read.
     */
    public static function resolve(
        string $name,
        ?string $id = null,
        ?string $hint = null,
        ?string $error = null,
        mixed $errors = null,
        string $bag = 'default',
    ): self {
        $resolvedId = $id ?? self::idFor($name);

        $message = $error ?? self::messageFor($name, $errors, $bag);

        $hintId = $hint === null || $hint === '' ? null : $resolvedId.'-hint';
        $errorId = $message === null ? null : $resolvedId.'-error';

        return new self(
            name: $name,
            id: $resolvedId,
            hintId: $hintId,
            errorId: $errorId,
            message: $message,
            // Hint before error, which is the order they are read in and the
            // order they appear on screen.
            describedBy: array_values(array_filter([$hintId, $errorId])),
            invalid: $message !== null,
        );
    }

    /**
     * The value for an `aria-describedby` attribute, or null when there is
     * nothing to point at.
     *
     * Null rather than an empty string on purpose: `aria-describedby=""` is a
     * pointer to nothing, and some assistive technology treats it as a broken
     * reference rather than an absent one.
     */
    public function describedBy(): ?string
    {
        return $this->describedBy === [] ? null : implode(' ', $this->describedBy);
    }

    /**
     * A DOM id derived from a field name.
     *
     * Array-style names (`address[line1]`, `items.0.qty`) are extremely common
     * in Laravel forms and are not valid on their own in an id used by a
     * fragment reference, so the brackets and dots are flattened.
     */
    public static function idFor(string $name): string
    {
        $flattened = str_replace(['[]', '[', ']', '.', '_'], ['', '-', '', '-', '-'], $name);

        return trim(Str::slug($flattened, '-'), '-') ?: 'field';
    }

    /**
     * The first message for this field, from whichever bag shape we were given.
     */
    private static function messageFor(string $name, mixed $errors, string $bag): ?string
    {
        // Laravel's validation errors are keyed with dots, never brackets.
        $key = str_replace(['][', '[', ']'], ['.', '.', ''], $name);

        $errors ??= self::errorsFromSession();

        if ($errors instanceof ViewErrorBag) {
            $errors = $errors->getBag($bag);
        }

        if ($errors instanceof MessageBag) {
            return $errors->has($key) ? $errors->first($key) : null;
        }

        if (is_array($errors)) {
            $message = $errors[$key] ?? null;

            if (is_array($message)) {
                $message = $message[0] ?? null;
            }

            return is_string($message) && $message !== '' ? $message : null;
        }

        return null;
    }

    /**
     * Fall back to the session's error bag.
     *
     * The `web` middleware group shares `$errors` into every view, but a
     * component rendered outside a request, a mailable, a test, a console
     * preview, has no such variable. Reading the session directly means the
     * component behaves the same either way instead of silently losing errors.
     */
    private static function errorsFromSession(): ?ViewErrorBag
    {
        if (! app()->bound('session')) {
            return null;
        }

        $errors = app('session.store')->get('errors');

        return $errors instanceof ViewErrorBag ? $errors : null;
    }
}
