<?php

declare(strict_types=1);

use WSU\WayneUi\Support\Options;

/*
|--------------------------------------------------------------------------
| Options::map()
|--------------------------------------------------------------------------
|
| Options::map() used to return a value => label map. json_encode()d and
| handed to RadioGroup.vue or Select.vue the way a controller sharing one
| options array to both an Inertia prop and a Blade select naturally would,
| Vue 3's v-for over a plain object yields its values only: every option
| rendered with its label as the value and the identifier gone, with nothing
| louder than a dev-only console warning. RadioGroup.vue and Select.vue
| already document and read `[{ value, label }]`, so map() now returns that
| list, once, rather than a shape that only happens to work on the Blade
| path.
|
*/

it('returns a list of value/label pairs, the shape RadioGroup.vue and Select.vue document', function () {
    $mapped = Options::map(['fall' => 'Fall 2027', 'winter' => 'Winter 2027']);

    expect($mapped)->toBe([
        ['value' => 'fall', 'label' => 'Fall 2027'],
        ['value' => 'winter', 'label' => 'Winter 2027'],
    ]);

    // A PHP list serialises to a JSON array; a value => label map serialises
    // to a JSON object, which is exactly the shape Vue's v-for stopped
    // reading correctly.
    expect(json_encode($mapped))
        ->toBe('[{"value":"fall","label":"Fall 2027"},{"value":"winter","label":"Winter 2027"}]')
        ->toStartWith('[')
        ->not->toStartWith('{');
});

it('keeps a numeric key as the identifier, not the label, in the value slot', function () {
    // PHP coerces `1 => 'Freshman'` to an integer key, and reading an int key
    // as "this is a plain list" submitted the label where the server
    // expected the identifier `1`.
    $mapped = Options::map([1 => 'Freshman', 2 => 'Sophomore']);

    expect($mapped)->toBe([
        ['value' => '1', 'label' => 'Freshman'],
        ['value' => '2', 'label' => 'Sophomore'],
    ]);
});

it('uses the label as its own value for a plain list', function () {
    $mapped = Options::map(['Fall', 'Winter', 'Spring']);

    expect($mapped)->toBe([
        ['value' => 'Fall', 'label' => 'Fall'],
        ['value' => 'Winter', 'label' => 'Winter'],
        ['value' => 'Spring', 'label' => 'Spring'],
    ]);
});

it('accepts any iterable, not only a plain array', function () {
    $mapped = Options::map((function () {
        yield 'fall' => 'Fall 2027';
        yield 'winter' => 'Winter 2027';
    })());

    expect($mapped)->toBe([
        ['value' => 'fall', 'label' => 'Fall 2027'],
        ['value' => 'winter', 'label' => 'Winter 2027'],
    ]);
});
