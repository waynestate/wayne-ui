<?php

declare(strict_types=1);

namespace WSU\WayneUi\Support;

/**
 * The `options` shape every select and radio group accepts: a plain list,
 * where each entry is its own value and its own label, or a map of value =>
 * label, because both are what a controller naturally has on hand.
 *
 *     ['Fall', 'Winter', 'Spring']                 list: value === label
 *     ['fall' => 'Fall 2027', 'winter' => 'Winter 2027']   map: key is the value
 *     [1 => 'Freshman', 2 => 'Sophomore']           map: key is the value, "1" and "2"
 *
 * WHY THIS IS array_is_list() ON THE WHOLE ARRAY, NOT is_int() ON EACH PAIR
 * ---------------------------------------------------------------------------
 * PHP coerces a numeric string key to an int when it builds the array, so
 * `[1 => 'Freshman', 2 => 'Sophomore']` and a plain list re-keyed 0, 1 by
 * `['Freshman', 'Sophomore']` hand a foreach loop the exact same shape of
 * pair: an int key, a string value. Deciding per pair cannot tell them
 * apart and reads the first as the second, which renders `value="Freshman"`
 * and submits a display string where the server asked for the identifier
 * `1`. array_is_list() looks at the whole array instead: keys 0, 1, 2 in
 * order and nothing else is a list, and `[1 => …, 2 => …]` is not one,
 * because a list never starts at 1. That is the one fact PHP kept about the
 * caller's intent, so this reads only that, once, rather than guessing
 * pair by pair.
 *
 * WHY THE RETURN SHAPE IS A LIST OF {value, label} PAIRS, NOT A value => label MAP
 * ---------------------------------------------------------------------------
 * It used to be the map. A controller that shares one options array with both
 * a Blade `<select>` and an Inertia page prop hands the exact same value this
 * method returns to `RadioGroup.vue` and `Select.vue`, which document and
 * `v-for` over an array of `{ value, label }` objects. A PHP map serialises
 * to a JSON object, and Vue 3's `v-for` over a plain object with a single
 * alias yields its values, not its entries: every option rendered with its
 * label as the value and the identifier gone, silently, with nothing louder
 * than a dev-only console warning. Returning the list shape here means the
 * one function both paths call already produces what each one needs; a
 * reader following the documented API does not have to know which shape they
 * were handed. `radio.blade.php` and `select.blade.php` iterate the list.
 *
 * Mirrors wsu_options_map() in php/standalone/wayne-ui.php, which keeps the
 * value => label map, because the framework-free path has no Vue counterpart
 * to agree with and every one of its callers already consumes that shape.
 */
final class Options
{
    /**
     * @param  iterable<int|string, mixed>  $options
     * @return list<array{value: string, label: mixed}> in the order given
     */
    public static function map(iterable $options): array
    {
        $options = is_array($options) ? $options : iterator_to_array($options);
        $isList = array_is_list($options);

        $map = [];

        foreach ($options as $optionValue => $optionLabel) {
            $value = $isList ? (string) $optionLabel : (string) $optionValue;
            $map[] = ['value' => $value, 'label' => $optionLabel];
        }

        return $map;
    }
}
