<?php

declare(strict_types=1);

namespace Tests\Feature;

use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/**
 * The markup contract, checked against this application's real HTTP responses.
 *
 * apps/examples/static-html/index.html and public-app.html are the source of
 * truth for what WayneUI markup looks like, and scripts/extract-contract.mjs
 * turns them into contract/markup-contract.json. php/tests/Feature/MarkupContractTest.php
 * holds the Blade components to that file; this one holds the *application* to
 * it, which is a different claim: components that can emit the right markup, and
 * a page that actually does.
 *
 * Note the direction of every assertion. The contract must be a SUBSET of what
 * the page renders. A page may contain more than the example does; it may never
 * contain less.
 *
 * WHY the internal page is fetched through a failed submit: the static template
 * shows the Reason field in its error state, so `wsu-field__error` is in the
 * contract. A freshly loaded form has no errors and should not pretend to. The
 * equivalent state in a working application is the redirect back from a failed
 * POST, which is what this renders, and it exercises the thing worth exercising
 * anyway: the form components reading Laravel's error bag with nothing passed to
 * them.
 */
final class MarkupContractTest extends TestCase
{
    /** @var array<string, mixed>|null */
    private static ?array $contract = null;

    /** @return array<string, mixed> */
    private function contract(): array
    {
        if (self::$contract !== null) {
            return self::$contract;
        }

        $candidates = [
            // The package as this application consumes it. The Composer path
            // repository symlinks the repository root here, so the contract the
            // components are built against is the one we read.
            base_path('vendor/waynestate/wayne-ui/contract/markup-contract.json'),
            dirname(__DIR__, 5).'/contract/markup-contract.json',
        ];

        foreach ($candidates as $path) {
            if (is_file($path)) {
                return self::$contract = json_decode(
                    (string) file_get_contents($path), true, 512, JSON_THROW_ON_ERROR
                );
            }
        }

        $this->fail(
            "contract/markup-contract.json was not found.\n".
            "Run: node scripts/extract-contract.mjs\n".
            'Looked in: '.implode(', ', $candidates)
        );
    }

    /**
     * The page for a template, as a browser would receive it.
     */
    private function render(string $template): string
    {
        if ($template === 'public') {
            return $this->get('/catalog')->assertOk()->getContent();
        }

        // Empty reason, unticked advisor box: four messages, one of them the
        // custom one the controller writes.
        $response = $this->followingRedirects()->post('/override', [
            'course' => 'MAT 2010',
            'reason' => '',
            'term' => 'winter-2027',
        ]);

        return $response->assertOk()->getContent();
    }

    /**
     * Every element carrying a component class, with the tag it used and the
     * accessibility attributes it carried.
     *
     * Mirrors elementsFor() in scripts/extract-contract.mjs, including the word
     * boundary, so `wsu-app-bar__search` groups the field, the row and the
     * toggle exactly as the extractor does.
     *
     * @return array{tags: list<string>, a11y: list<string>, count: int}
     */
    private function elementsFor(string $html, string $componentClass): array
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
                // Anchored on whitespace rather than \b: bare `hidden` shares
                // a word boundary with the tail of `aria-hidden`, both sides
                // of the hyphen. Also covers the boolean form's true last
                // token: the outer match excludes the tag's closing `>`, so
                // an attribute with nothing after it but that `>` ends the
                // captured string outright, and only `$` catches that.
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

    /** @return list<string> */
    private function classesIn(string $html): array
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

    /** @return array<string, array{string}> */
    public static function templates(): array
    {
        return [
            'internal' => ['internal'],
            'public' => ['public'],
        ];
    }

    /* ------------------------------------------------------------ classes */

    #[DataProvider('templates')]
    public function test_it_emits_every_class_the_static_template_does(string $template): void
    {
        $spec = $this->contract()['templates'][$template];

        $missing = array_values(array_diff($spec['classes'], $this->classesIn($this->render($template))));

        $this->assertSame([], $missing, sprintf(
            "The %s page is missing %d class(es) the static template emits:\n  %s\nSource of truth: %s",
            $template,
            count($missing),
            implode("\n  ", $missing),
            $spec['source'],
        ));
    }

    /* --------------------------------------------------- data attributes */

    #[DataProvider('templates')]
    public function test_it_emits_every_behaviour_hook_the_theme_runtime_drives(string $template): void
    {
        $spec = $this->contract()['templates'][$template];
        $html = $this->render($template);

        // One hook is an opt-out rather than a wire-up, and its presence here
        // would be a defect rather than coverage. The static template's error
        // summary is a permanent demonstration, rendered on every visit, so it
        // carries data-wsu-error-summary="component" to stop the runtime
        // stealing focus on arrival; that is why the attribute is in the
        // contract at all. This application's summary renders only after a
        // failed POST, where the runtime's focus IS the announcement, and this
        // page shipping the opt-out left the summary with no role and no
        // focus: silent to exactly the person it exists for. So the one
        // attribute whose absence is correct is exempted by name, with the
        // reason, rather than the direction of the whole assertion loosening.
        $optOuts = ['data-wsu-error-summary'];

        $missing = array_values(array_filter(
            $spec['dataAttributes'],
            static fn (string $attribute): bool => ! in_array($attribute, $optOuts, true)
                && ! str_contains($html, $attribute)
        ));

        // These are the behavioral half of the contract. wayne-ui-theme.js finds
        // the drawer, the search and the theme toggle through them, so a page
        // that renders the right classes without them looks correct and does
        // nothing at all.
        $this->assertSame([], $missing, 'Missing behavior hooks: '.implode(', ', $missing));
    }

    /* ---------------------------------------------------------- component */

    #[DataProvider('templates')]
    public function test_it_uses_the_same_element_and_aria_for_every_component(string $template): void
    {
        $spec = $this->contract()['templates'][$template];
        $html = $this->render($template);

        foreach ($spec['components'] as $component => $expected) {
            $actual = $this->elementsFor($html, $component);

            $this->assertGreaterThan(
                0,
                $actual['count'],
                "The {$template} page renders no .{$component} at all."
            );

            // The tag is not cosmetic. A <nav> that becomes a <div> loses its
            // landmark, and a <button> that becomes an <a> loses Space, Enter
            // and the difference between navigating and acting.
            $this->assertSame([], array_values(array_diff($expected['tags'], $actual['tags'])), sprintf(
                '.%s should use <%s> but rendered <%s>',
                $component,
                implode('>, <', $expected['tags']),
                implode('>, <', $actual['tags']),
            ));

            // These are the attributes a reimplementation quietly drops: the
            // markup still looks right and the component is broken for anyone
            // not using a mouse.
            $this->assertSame(
                [],
                array_values(array_diff($expected['a11y'], $actual['a11y'])),
                ".{$component} is missing ".implode(', ', array_diff($expected['a11y'], $actual['a11y']))
            );
        }
    }

    /* ---------------------------------------------------------- landmarks */

    #[DataProvider('templates')]
    public function test_it_renders_a_navigable_document(string $template): void
    {
        $spec = $this->contract()['templates'][$template];
        $html = $this->render($template);
        $landmarks = $spec['landmarks'];

        if ($landmarks['skipLink']) {
            $this->assertMatchesRegularExpression('/class="[^"]*wsu-skip-link/', $html);
        }

        if ($landmarks['main']) {
            $this->assertMatchesRegularExpression('/<main[^>]*id="main"/', $html);
        }

        if ($landmarks['mainFocusable']) {
            // Without tabindex the browser scrolls to <main> and leaves focus on
            // <body>, so the skip link works for a mouse user and does nothing
            // at all for a keyboard one.
            $this->assertMatchesRegularExpression('/<main[^>]*tabindex="-1"/', $html);
        }

        if ($landmarks['lang']) {
            $this->assertMatchesRegularExpression('/<html[^>]*\blang="/', $html);
        }

        if ($landmarks['navLabelled']) {
            preg_match_all('/<nav\b([^>]*)>/', $html, $navs);

            foreach ($navs[1] as $attributes) {
                $this->assertMatchesRegularExpression(
                    '/aria-label(ledby)?=/',
                    $attributes,
                    "A <nav> was rendered with no accessible name: <nav{$attributes}>"
                );
            }
        }
    }

    /* ---------------------------------------------------------- decisions */

    public function test_it_matches_the_recorded_chrome_decision_for_each_template(): void
    {
        $decisions = $this->contract()['decisions'];

        $internal = $this->render('internal');
        $public = $this->render('public');

        // Internal: one compact bar, shield only, no official masthead.
        $this->assertSame('wsu-app-bar--compact', $decisions['internal']['chrome']);
        $this->assertStringContainsString('wsu-app-bar--compact', $internal);
        $this->assertFalse($decisions['internal']['hasOfficialMasthead']);
        $this->assertStringNotContainsString('class="wsuheader"', $internal);

        // Public: the official chrome, and the search that expands rather than
        // sitting next to the masthead's wayne.edu field looking identical.
        $this->assertTrue($decisions['public']['hasOfficialMasthead']);
        $this->assertStringContainsString('class="wsuheader"', $public);
        $this->assertStringContainsString('class="wsufooter"', $public);
        $this->assertStringContainsString('wsu-app-bar__search--expandable', $public);
        $this->assertStringNotContainsString('wsu-app-bar--compact', $public);
    }

    /* ------------------------------------------------------------- theme */

    #[DataProvider('templates')]
    public function test_it_follows_the_operating_system_and_falls_back_to_light(string $template): void
    {
        $html = $this->render($template);

        // The pre-paint script is the only thing that decides the theme. An
        // explicit choice stored under wsu-theme always wins, but while none is
        // stored the page follows the OS preference, because someone who has
        // already set their machine to dark should not have to say so again.
        $this->assertStringContainsString("localStorage.getItem('wsu-theme')", $html);
        $this->assertStringContainsString('prefers-color-scheme', $html);

        // An unrecognised stored value is discarded and falls through to the
        // OS preference, not straight to light.
        $this->assertStringContainsString("stored !== 'wsu' &&", $html);
    }

    /* --------------------------------------------------- the error bag */

    public function test_the_form_components_wire_up_a_real_validation_error(): void
    {
        $html = $this->render('internal');

        // Nothing in resources/views/registration.blade.php passes a message, an
        // id, an aria-describedby or an aria-invalid. All of it comes from the
        // error bag Laravel flashed on the failed POST.
        $this->assertStringContainsString('Tell us why you need this override.', $html);
        $this->assertStringContainsString('Confirm that you have spoken with your advisor.', $html);

        $this->assertMatchesRegularExpression(
            '/<textarea[^>]*\bid="reason"[^>]*aria-invalid="true"/s',
            $html,
            'The textarea should be marked invalid by the component, not by the page.'
        );

        $this->assertMatchesRegularExpression(
            '/<textarea[^>]*aria-describedby="[^"]*reason-error/s',
            $html,
            'The error message must be associated with the field it describes (WCAG 3.3.1).'
        );

        $this->assertMatchesRegularExpression(
            '/<p class="wsu-field__error" id="reason-error">/',
            $html,
            'The id in aria-describedby has to resolve to an element that exists.'
        );

        // The summary is focusable and carries no role, because the shared
        // runtime's initErrorSummary() focuses the first summary it finds and
        // a newly focused element is announced; role="alert" on the same
        // element would announce it twice. The page must NOT opt out either:
        // this application shipped a manual data-wsu-error-summary="component"
        // from the native-autofocus era, and once the component dropped the
        // role, that opt-out left the summary silent, no role and no focus.
        // These assertions pin all three legs of the new arrangement.
        $this->assertStringContainsString('wsu-error-summary', $html);
        $this->assertMatchesRegularExpression(
            '/<div class="wsu-error-summary"\s+id="error-summary"\s+tabindex="-1">/s',
            $html
        );
        $this->assertDoesNotMatchRegularExpression(
            '/id="error-summary"[^>]*role="alert"/s',
            $html,
            'The focused summary must not also be an alert; that is a double announcement.'
        );
        $this->assertStringNotContainsString(
            'data-wsu-error-summary="component"',
            $html,
            'Opting out of the runtime focus with no role would leave the summary silent.'
        );

        // Every entry links to the field it describes, and every target exists.
        preg_match('/<ul class="wsu-error-summary__list">(.*?)<\/ul>/s', $html, $list);
        preg_match_all('/href="#([^"]+)"/', $list[1] ?? '', $targets);

        $this->assertSame(['reason', 'advisor'], $targets[1]);

        foreach ($targets[1] as $id) {
            $this->assertMatchesRegularExpression(
                '/\bid="'.preg_quote($id, '/').'"/',
                $html,
                "The error summary links to #{$id}, which is not on the page."
            );
        }
    }

    /**
     * The submitted values survive a failed validation.
     *
     * Losing a user's input on an error is rude and is also WCAG 3.3.4: re-typing
     * a long form is hardest for exactly the people who find typing hardest.
     */
    public function test_it_redisplays_what_was_typed(): void
    {
        $html = $this->followingRedirects()
            ->post('/override', ['course' => 'CSC 2110', 'reason' => 'too short', 'term' => 'fall-2027'])
            ->assertOk()
            ->getContent();

        $this->assertMatchesRegularExpression('/<input[^>]*id="course"[^>]*value="CSC 2110"/', $html);
        $this->assertStringContainsString('too short', $html);
        $this->assertMatchesRegularExpression('/<option value="fall-2027" selected>/', $html);
    }
}
