<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Config;
use WSU\WayneUi\Breadcrumbs;
use WSU\WayneUi\Support\OfficialChrome;

/*
|--------------------------------------------------------------------------
| The markup contract
|--------------------------------------------------------------------------
|
| apps/examples/static-html/index.html and public-app.html are the source of
| truth for what WayneUI markup looks like, and scripts/extract-contract.mjs
| turns them into contract/markup-contract.json. This file reads that JSON and
| asserts the Blade components emit the same thing.
|
| WHY read the JSON rather than write the assertions out here: a hand-written
| snapshot records what the components did on the day it was written. It cannot
| notice that a template changed, which is the one failure worth catching -
| "the four consumer paths render identically" is only true while something is
| checking, and a snapshot of ourselves is not that something.
|
| Note the direction of every assertion: the contract must be a SUBSET of what
| Blade renders. A page may contain more than the example does; it may never
| contain less.
|
*/

/** @return array<string, mixed> */
function wayneUiContract(): array
{
    static $contract = null;

    if ($contract === null) {
        $path = dirname(__DIR__, 3).'/contract/markup-contract.json';

        expect(file_exists($path))->toBeTrue(
            'contract/markup-contract.json is missing. Run: node scripts/extract-contract.mjs'
        );

        $contract = json_decode((string) file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);
    }

    return $contract;
}

/**
 * Every element carrying a component class, with the tag it used and the
 * accessibility attributes it carried.
 *
 * Mirrors elementsFor() in scripts/extract-contract.mjs. Same class-boundary
 * matching, so `wsu-app-bar__search` groups the field, the row and the toggle
 * exactly as the extractor does.
 *
 * @return array{tags: list<string>, a11y: list<string>, count: int}
 */
function wayneUiElementsFor(string $html, string $componentClass): array
{
    $a11yAttributes = [
        'aria-current', 'aria-label', 'aria-labelledby', 'aria-describedby',
        'aria-hidden', 'aria-invalid', 'aria-expanded', 'aria-selected', 'aria-controls', 'aria-live',
        'role', 'scope', 'tabindex', 'hidden', 'autofocus',
    ];

    preg_match_all(
        '/<([a-z0-9]+)([^>]*\bclass="[^"]*\b'.preg_quote($componentClass, '/').'\b[^"]*"[^>]*)>/i',
        $html,
        $matches,
        PREG_SET_ORDER
    );

    $tags = [];
    $a11y = [];

    foreach ($matches as [, $tag, $attributes]) {
        $tags[strtolower($tag)] = true;

        foreach ($a11yAttributes as $attribute) {
            // Anchored on whitespace rather than \b: bare `hidden` shares a word
            // boundary with the tail of `aria-hidden`, both sides of the hyphen,
            // so \bhidden\b matched an aria-hidden element carrying no real
            // `hidden` attribute at all. Also covers the boolean form, since
            // `hidden` on its own has no `=` to anchor on.
            if (preg_match('/(?:^|\s)'.preg_quote($attribute, '/').'(=|\s|$)/', $attributes)) {
                $a11y[$attribute] = true;
            }
        }
    }

    return [
        'tags' => array_keys($tags),
        'a11y' => array_keys($a11y),
        'count' => count($matches),
    ];
}

function wayneUiAttrValue(string $attrs, string $name): ?string
{
    if (preg_match('/\b'.preg_quote($name, '/').'="([^"]*)"/', $attrs, $matches)) {
        return trim($matches[1]);
    }

    return null;
}

/**
 * Attributes whose entire purpose is to point at something, and the facts
 * this test compares about them. Mirrors POINTING_ATTRS/classifyPointer/
 * extractLinks in scripts/extract-contract.mjs; see that file's comment for
 * the rule this applies (external URLs compared exactly, id references
 * compared by the kind of element they resolve to, everything else only for
 * presence).
 */
function wayneUiClassifyPointer(string $attr, string $value): ?array
{
    if ($value === '') {
        return null;
    }

    $idRefAttrs = ['for', 'aria-controls', 'aria-describedby', 'aria-labelledby', 'headers'];
    if (in_array($attr, $idRefAttrs, true)) {
        return ['kind' => 'ref', 'ids' => array_values(array_filter(preg_split('/\s+/', $value) ?: []))];
    }

    if (str_starts_with($value, '#')) {
        if (strlen($value) === 1) {
            return ['kind' => 'route'];
        }

        return ['kind' => 'ref', 'ids' => [substr($value, 1)]];
    }

    if (preg_match('/^[a-z][a-z0-9+.\-]*:/i', $value)) {
        return ['kind' => 'external', 'value' => $value];
    }

    return ['kind' => 'route'];
}

/** @return array<string, string> id => the tag name that declares it */
function wayneUiIdTagsIn(string $html): array
{
    preg_match_all('/<([a-z0-9]+)\b[^>]*\bid="([^"]+)"/i', $html, $matches, PREG_SET_ORDER);

    $map = [];
    foreach ($matches as [, $tag, $id]) {
        $map[$id] = strtolower($tag);
    }

    return $map;
}

/**
 * The pointing-attribute facts for every component class, attributed to the
 * nearest enclosing element carrying one of the contract's classes,
 * including itself.
 *
 * A plain footer link (`<a href="https://wayne.edu/">`, no class of its own)
 * belongs to `wsu-footer` because that is its nearest classed ancestor. A
 * `wsu-tabs__tab` belongs to itself, not to the `wsu-tabs` around it, because
 * it carries a contract class directly. That "nearest, including self" rule
 * is what lets `wsu-shell`, which wraps the entire application, come out with
 * none of its own: every pointing attribute inside it belongs to something
 * more specific. Mirrors extractLinks() in scripts/extract-contract.mjs.
 *
 * @param  list<string>  $componentClasses
 * @return array<string, array<string, array{external?: list<string>, route?: bool, ref?: list<string>, refBroken?: bool}>>
 */
function wayneUiExtractLinks(string $html, array $componentClasses): array
{
    $pointingAttrs = ['href', 'src', 'for', 'aria-controls', 'aria-describedby', 'aria-labelledby', 'headers'];
    $voidElements = ['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'];
    $componentSet = array_flip($componentClasses);
    $idTags = wayneUiIdTagsIn($html);

    preg_match_all('/<(\/?)([a-zA-Z][\w-]*)((?:\s[^<>]*)?)\/?>/', $html, $matches, PREG_SET_ORDER);

    $stack = [null];
    /** @var array<string, array<string, array{external: array<string, true>, route: bool, ref: array<string, true>, refBroken: bool}>> $links */
    $links = [];

    foreach ($matches as $tagMatch) {
        [$whole, $closing, $tagRaw, $attrs] = $tagMatch;
        $tag = strtolower($tagRaw);

        if ($closing !== '') {
            if (count($stack) > 1) {
                array_pop($stack);
            }

            continue;
        }

        $classAttr = wayneUiAttrValue($attrs, 'class') ?? '';
        $classes = preg_split('/\s+/', trim($classAttr)) ?: [];
        $selfOwner = null;
        foreach ($classes as $class) {
            if (isset($componentSet[$class])) {
                $selfOwner = $class;
                break;
            }
        }
        $owner = $selfOwner ?? end($stack);

        foreach ($pointingAttrs as $attr) {
            $value = wayneUiAttrValue($attrs, $attr);
            if ($value === null || $owner === null) {
                continue;
            }

            $classified = wayneUiClassifyPointer($attr, $value);
            if ($classified === null) {
                continue;
            }

            $links[$owner][$attr] ??= ['external' => [], 'route' => false, 'ref' => [], 'refBroken' => false];

            if ($classified['kind'] === 'external') {
                $links[$owner][$attr]['external'][$classified['value']] = true;
            } elseif ($classified['kind'] === 'route') {
                $links[$owner][$attr]['route'] = true;
            } else {
                foreach ($classified['ids'] as $id) {
                    if (isset($idTags[$id])) {
                        $links[$owner][$attr]['ref'][$idTags[$id]] = true;
                    } else {
                        $links[$owner][$attr]['refBroken'] = true;
                    }
                }
            }
        }

        $selfClosing = str_ends_with(rtrim($whole), '/>') || in_array($tag, $voidElements, true);
        if (! $selfClosing) {
            $stack[] = $owner;
        }
    }

    $out = [];
    foreach ($links as $owner => $attrs) {
        foreach ($attrs as $attr => $entry) {
            $record = [];
            if ($entry['external'] !== []) {
                $record['external'] = array_keys($entry['external']);
                sort($record['external']);
            }
            if ($entry['route']) {
                $record['route'] = true;
            }
            if ($entry['ref'] !== []) {
                $record['ref'] = array_keys($entry['ref']);
                sort($record['ref']);
            }
            if ($entry['refBroken']) {
                $record['refBroken'] = true;
            }
            $out[$owner][$attr] = $record;
        }
    }

    return $out;
}

/** @return list<string> */
function wayneUiClassesIn(string $html): array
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

    return array_keys($classes);
}

/**
 * Render one of the fixture pages, which compose the Blade components into the
 * same page the corresponding static template describes.
 */
function wayneUiRender(string $template): string
{
    Config::set('wayne-ui.template', $template);

    // The example templates both show the ribbon, so the contract expects the
    // class; Testbench runs as "testing", which is non-production.
    Config::set('wayne-ui.environment.ribbon', $template === 'internal');

    // The trail is request-scoped and the fixture pushes to it, so a test that
    // renders both pages must not accumulate one page's crumbs into the other.
    app(Breadcrumbs::class)->clear();

    return (string) view($template === 'public' ? 'public-page' : 'internal-page')->render();
}

/* ---------------------------------------------------------------- classes */

it('emits every class the static template does', function (string $template) {
    $contract = wayneUiContract()['templates'][$template];

    $rendered = wayneUiClassesIn(wayneUiRender($template));
    $missing = array_values(array_diff($contract['classes'], $rendered));

    expect($missing)->toBe([], sprintf(
        "The Blade %s template is missing %d class(es) the static template emits:\n  %s\n".
        'Source of truth: %s',
        $template,
        count($missing),
        implode("\n  ", $missing),
        $contract['source'],
    ));
})->with(['internal', 'public']);

/* ------------------------------------------------------- data attributes */

it('emits every data-wsu-* hook theme.js drives', function (string $template) {
    $contract = wayneUiContract()['templates'][$template];

    $html = wayneUiRender($template);

    $missing = array_values(array_filter(
        $contract['dataAttributes'],
        fn (string $attribute): bool => ! str_contains($html, $attribute)
    ));

    // These are the behaviour contract, not decoration: theme.js finds the
    // drawer, the search and the theme toggle through them, so a component that
    // renders the right classes without them looks correct and does nothing.
    expect($missing)->toBe([], 'Missing behaviour hooks: '.implode(', ', $missing));
})->with(['internal', 'public']);

/* ------------------------------------------------------------- component */

it('uses the same element and the same ARIA for every component', function (string $template) {
    $contract = wayneUiContract()['templates'][$template];
    $html = wayneUiRender($template);

    foreach ($contract['components'] as $component => $expected) {
        $actual = wayneUiElementsFor($html, $component);

        expect($actual['count'])->toBeGreaterThan(
            0,
            "The Blade {$template} template renders no .{$component} at all."
        );

        // The tag is not cosmetic. A <nav> that becomes a <div> loses its
        // landmark, a <button> that becomes an <a> loses Space, Enter and the
        // difference between navigating and acting, and a tag that the
        // contract never listed is this path quietly diverging from the
        // other three - equality both ways, not just "at least these".
        $missingTags = array_values(array_diff($expected['tags'], $actual['tags']));
        $extraTags = array_values(array_diff($actual['tags'], $expected['tags']));

        expect([$missingTags, $extraTags])->toBe(
            [[], []],
            ".{$component} tags do not match the contract: ".
            'missing <'.implode('>, <', $missingTags).'>, '.
            'extra <'.implode('>, <', $extraTags).'>'
        );

        // These are the attributes a reimplementation quietly drops: the markup
        // still looks right and the component is broken for anyone not using a
        // mouse.
        expect(array_diff($expected['a11y'], $actual['a11y']))->toBe(
            [],
            ".{$component} is missing ".implode(', ', array_diff($expected['a11y'], $actual['a11y']))
        );
    }
})->with(['internal', 'public']);

/* ----------------------------------------------------------------- links */

it('points every href, src, for and ARIA reference at the same target the static template does', function (string $template) {
    $contract = wayneUiContract()['templates'][$template];
    $html = wayneUiRender($template);
    $actualLinks = wayneUiExtractLinks($html, array_keys($contract['components']));

    foreach ($contract['components'] as $component => $expected) {
        $expectedLinks = $expected['links'] ?? [];
        $actual = $actualLinks[$component] ?? [];

        foreach ($expectedLinks as $attr => $rule) {
            $actualRule = $actual[$attr] ?? [];

            // An href or src with a URI scheme is a destination in its own
            // right: the value is the whole point, so every one the template
            // uses has to appear here too. A page may contain more than the
            // template does, so extra targets are not flagged, the same
            // "subset, never fewer" rule the class and a11y checks already
            // use. This is what would have caught HandleWayneUi emitting
            // `url` where the Vue chrome reads `href`: the anchor rendered
            // with the attribute missing or empty, so the expected target is
            // not found at all.
            if (! empty($rule['external'])) {
                $actualExternal = $actualRule['external'] ?? [];
                $missing = array_values(array_diff($rule['external'], $actualExternal));

                expect($missing)->toBe([], sprintf(
                    "%s's %s in the Blade %s template is missing target(s) the static template points at:\n  %s",
                    $component,
                    $attr,
                    $template,
                    implode("\n  ", $missing),
                ));
            }

            // An in-app route, a relative asset path, or this project's "#"
            // placeholder link is allowed to differ between the static
            // template and a real application, so only presence is compared:
            // something has to be there, not the literal string.
            if (! empty($rule['route'])) {
                $hasSomething = ! empty($actualRule['route'])
                    || ! empty($actualRule['external'])
                    || ! empty($actualRule['ref']);

                expect($hasSomething)->toBeTrue(
                    "{$component}'s {$attr} in the Blade {$template} template is missing or empty; ".
                    'the static template gives it a value.'
                );
            }

            // for, aria-controls, aria-describedby, aria-labelledby, headers,
            // and a fragment href like "#main", point at an id. The id
            // string itself is allowed to differ per render, generated ids
            // are not stable across implementations, so what has to match is
            // the kind of element every reference the template makes
            // resolves to, again as a subset: a page may resolve a reference
            // to a kind of element the static template never shows.
            if (! empty($rule['ref'])) {
                $actualRef = $actualRule['ref'] ?? [];
                $missing = array_values(array_diff($rule['ref'], $actualRef));

                expect($missing)->toBe([], sprintf(
                    "%s's %s in the Blade %s template does not resolve to <%s>, the kind of element the ".
                    'static template points at.',
                    $component,
                    $attr,
                    $template,
                    implode('>, <', $missing),
                ));
            }
        }
    }

    // A reference that resolves to nothing is a defect regardless of what the
    // template does, checked for every component this page renders, not only
    // the ones the contract records a rule for.
    foreach ($actualLinks as $component => $attrs) {
        foreach ($attrs as $attr => $rule) {
            expect($rule['refBroken'] ?? false)->toBeFalse(
                "{$component}'s {$attr} references an id that does not exist in the Blade {$template} page."
            );
        }
    }
})->with(['internal', 'public']);

/* ------------------------------------------------------------- landmarks */

it('renders a navigable document', function (string $template) {
    $contract = wayneUiContract()['templates'][$template];
    $html = wayneUiRender($template);
    $landmarks = $contract['landmarks'];

    if ($landmarks['skipLink']) {
        expect($html)->toMatch('/class="[^"]*wsu-skip-link/');
    }

    if ($landmarks['main']) {
        expect($html)->toMatch('/<main[^>]*id="main"/');
    }

    if ($landmarks['mainFocusable']) {
        // Without tabindex the browser scrolls to <main> and leaves focus on
        // <body>, so the skip link works for a mouse user and does nothing at
        // all for a keyboard one.
        expect($html)->toMatch('/<main[^>]*tabindex="-1"/');
    }

    if ($landmarks['lang']) {
        expect($html)->toMatch('/<html[^>]*\blang="/');
    }

    if ($landmarks['navLabelled']) {
        preg_match_all('/<nav\b([^>]*)>/', $html, $navs);

        foreach ($navs[1] as $attributes) {
            expect($attributes)->toMatch(
                '/aria-label(ledby)?=/',
                "A <nav> was rendered with no accessible name: <nav{$attributes}>"
            );
        }
    }
})->with(['internal', 'public']);

/* ------------------------------------------------------------- decisions */

it('matches the recorded chrome decision for each template', function () {
    $decisions = wayneUiContract()['decisions'];

    $internal = wayneUiRender('internal');
    $public = wayneUiRender('public');

    // Internal: one compact bar, shield only, and no official masthead.
    expect($decisions['internal']['chrome'])->toBe('wsu-app-bar--compact')
        ->and($internal)->toContain('wsu-app-bar--compact')
        ->and($decisions['internal']['hasOfficialMasthead'])->toBeFalse()
        ->and($internal)->not->toContain('class="wsuheader"');

    // Public: the official chrome, and the expanding search.
    expect($decisions['public']['hasOfficialMasthead'])->toBeTrue()
        ->and($public)->toContain('class="wsuheader"')
        ->and($public)->toContain('wsu-app-bar__search--expandable')
        ->and($public)->not->toContain('wsu-app-bar--compact');
});

it('reads the official chrome from the dependency rather than a copied template', function () {
    // 1.x pasted a 2017 snapshot of the masthead into a Blade file and it
    // drifted for nine years. Nothing in php/resources may contain that markup.
    $views = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator(dirname(__DIR__, 2).'/resources/views')
    );

    foreach ($views as $file) {
        if (! $file->isFile()) {
            continue;
        }

        expect((string) file_get_contents($file->getPathname()))
            ->not->toContain('class="wsuheader"', "{$file->getFilename()} contains a copy of the official masthead.")
            ->not->toContain('class="wsufooter"', "{$file->getFilename()} contains a copy of the official footer.");
    }
});

it('serves the official chrome byte for byte from the build output', function () {
    OfficialChrome::flush();

    $dist = dirname(__DIR__, 3).'/packages/css/dist';

    expect((string) OfficialChrome::header())
        ->toBe(trim((string) file_get_contents($dist.'/official-header.html')))
        ->and((string) OfficialChrome::footer())
        ->toBe(trim((string) file_get_contents($dist.'/official-footer.html')));
});

it('fails loudly rather than silently dropping the university identity', function () {
    OfficialChrome::flush();

    // Both candidates miss: nothing published, and no dist alongside the code.
    Config::set('wayne-ui.assets.official_header', '/vendor/wayne-ui/not-published.html');
    $moved = dirname(__DIR__, 3).'/packages/css/dist/official-header.html';
    $temp = $moved.'.moved';

    rename($moved, $temp);

    try {
        expect(fn () => OfficialChrome::header())
            ->toThrow(RuntimeException::class, 'vendor:publish --tag=wayne-ui-assets');
    } finally {
        rename($temp, $moved);
        OfficialChrome::flush();
    }
});
