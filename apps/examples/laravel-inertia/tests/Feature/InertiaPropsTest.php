<?php

declare(strict_types=1);

namespace Tests\Feature;

use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/**
 * The server half of this application.
 *
 * The markup half is tests/js/markup-contract.test.js, which mounts the two page
 * components and checks the rendered DOM against contract/markup-contract.json.
 * It cannot be checked here: an Inertia response body is `<div id="app"
 * data-page="…">` and nothing else, so the only place the markup exists without
 * an SSR process or a real browser is where Vue runs.
 *
 * What this file checks is the input to that markup. HandleWayneUi shares five
 * things, and the page components render every piece of chrome from them. The
 * key set asserted below is the same one tests/js/props.js writes out, so a
 * change to the middleware's shape fails here and the fixture has to follow.
 */
final class InertiaPropsTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // No Vite build in the test environment, and the manifest is not what
        // this suite is about.
        $this->withoutVite();
    }

    public function test_it_shares_the_application_identity(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Registration')
                ->has('wayneUi.app', fn (Assert $app) => $app
                    ->where('name', 'Course Registration')
                    // Derived from the trail the controller pushed, so the tab,
                    // the <h1> and the last crumb cannot say different things.
                    ->where('title', 'Course Registration | Select courses')
                    ->where('heading', 'Select courses')
                    ->where('subheading', 'Winter 2027, registration closes 8 November')
                    ->where('home', '/')
                    ->where('template', 'internal')
                )
            );
    }

    public function test_it_shares_the_signed_in_user_as_one_label(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('wayneUi.user', fn (Assert $user) => $user
                    // The AccessID, because that is what people cross-reference
                    // between Banner, Academica and here.
                    ->where('label', 'ee6515')
                    ->where('name', 'Erin Ellis')
                    ->where('email', 'ee6515@wayne.edu')
                )
            );
    }

    /**
     * A shared prop is serialised into the HTML of every page.
     *
     * Sharing the whole user model would publish every column on it, including
     * anything the application later adds, in the page source. The bar shows one
     * label, so one label is what is shared.
     */
    public function test_it_shares_nothing_about_the_user_beyond_what_the_bar_shows(): void
    {
        $props = $this->get('/')->viewData('page')['props'];

        $this->assertSame(['label', 'name', 'email'], array_keys($props['wayneUi']['user']));
    }

    public function test_it_shares_the_trail_the_controller_pushed(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('wayneUi.breadcrumbs', 3)
                ->where('wayneUi.breadcrumbs.0.label', 'Home')
                ->where('wayneUi.breadcrumbs.1.label', 'Registration')
                ->where('wayneUi.breadcrumbs.2.label', 'Select courses')
                // The last crumb has no url and is flagged as the current page.
                // A link to the page you are on is a link that does nothing.
                ->where('wayneUi.breadcrumbs.2.url', null)
                ->where('wayneUi.breadcrumbs.2.current', true)
                ->where('wayneUi.breadcrumbs.0.current', false)
            );
    }

    /**
     * The trail is pushed by the controller, which runs after the middleware.
     *
     * HandleWayneUi shares closures for exactly this reason: a value read in the
     * middleware would always be the empty trail. This is the assertion that
     * would fail if someone changed them to values.
     */
    public function test_the_trail_is_resolved_after_the_controller_has_run(): void
    {
        $this->get('/catalog')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Catalog')
                ->has('wayneUi.breadcrumbs', 2)
                ->where('wayneUi.breadcrumbs.1.label', 'Computer Science')
                ->where('wayneUi.app.heading', 'Computer Science')
            );
    }

    /**
     * The pager links to `?page=N` and expects the response to say which page
     * it landed on. A controller that always answers "page 1" is why the
     * pager could mark the wrong page current and Next could never advance.
     */
    public function test_it_reflects_the_page_query_string(): void
    {
        $this->get('/catalog?page=2')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Catalog')
                ->where('page', 2)
                ->where('pages', 3)
            );

        $this->get('/catalog')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('page', 1));

        // Out of range either way, clamped rather than trusted.
        $this->get('/catalog?page=99')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('page', 3));

        $this->get('/catalog?page=0')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('page', 1));
    }

    /**
     * Only the server knows the route name.
     *
     * A Vue component comparing window.location.pathname gets it wrong for every
     * route with a parameter, and gets it differently wrong from the Blade
     * components, which is the drift this middleware exists to prevent.
     */
    public function test_it_resolves_the_current_navigation_item_on_the_server(): void
    {
        $home = $this->get('/')->viewData('page')['props']['wayneUi']['nav'];

        $this->assertSame(
            ['Term' => true, 'Catalog' => false, 'Advising' => false],
            array_combine(array_column($home['primary'], 'label'), array_column($home['primary'], 'current')),
        );

        // A group whose child is current reads as current too, otherwise the open
        // section gives no indication of where you are.
        $this->assertTrue($home['sidebar'][0]['current']);
        $this->assertFalse($home['sidebar'][1]['current']);
        $this->assertTrue($home['sidebar'][0]['items'][0]['current']);

        $catalog = $this->get('/catalog')->viewData('page')['props']['wayneUi']['nav'];

        $this->assertSame(
            ['Term' => false, 'Catalog' => true, 'Advising' => false],
            array_combine(array_column($catalog['primary'], 'label'), array_column($catalog['primary'], 'current')),
        );
    }

    public function test_it_shares_the_environment_in_words(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('wayneUi.environment', fn (Assert $environment) => $environment
                    ->where('name', 'testing')
                    ->where('production', false)
                    ->where('ribbon', true)
                    // 1.x said this by turning the bar maroon, which is
                    // information by color alone.
                    ->where('label', 'Testing. Data here is not real')
                )
            );
    }

    /**
     * The exact shape tests/js/props.js writes out.
     *
     * Everything the markup contract test renders is built from that fixture, so
     * a fixture that has drifted from the server would validate the pages against
     * props they never receive.
     */
    public function test_the_shared_prop_shape_is_the_one_the_vue_fixture_assumes(): void
    {
        $props = $this->get('/')->viewData('page')['props'];

        $this->assertSame(
            ['app', 'user', 'breadcrumbs', 'nav', 'environment'],
            array_keys($props['wayneUi']),
        );

        $this->assertSame(
            ['name', 'title', 'heading', 'subheading', 'home', 'template'],
            array_keys($props['wayneUi']['app']),
        );

        $this->assertSame(['primary', 'sidebar', 'sidebarEnabled'], array_keys($props['wayneUi']['nav']));

        $this->assertSame(
            ['name', 'production', 'ribbon', 'label'],
            array_keys($props['wayneUi']['environment']),
        );

        // `href` is what Breadcrumbs.vue actually binds. `Crumb` resolves it from
        // `url` or a route name, the same way HandleWayneUi does for nav items,
        // because the two halves disagreeing about this key is what rendered
        // every crumb targetless until a696ea4.
        $this->assertSame(
            ['label', 'url', 'icon', 'current', 'route', 'href'],
            array_keys($props['wayneUi']['breadcrumbs'][0]),
        );

        // Inertia's own middleware contributes these two.
        $this->assertArrayHasKey('errors', $props);
        $this->assertArrayHasKey('flash', $props);
    }

    /* ------------------------------------------------- validation errors */

    public function test_a_failed_submit_reaches_the_page_as_the_errors_prop(): void
    {
        $this->from('/')
            ->post('/override', ['course' => 'MAT 2010', 'reason' => '', 'term' => 'winter-2027'])
            ->assertRedirect('/')
            ->assertSessionHasErrors(['reason', 'advisor']);

        $this->followingRedirects()
            ->post('/override', ['course' => 'MAT 2010', 'reason' => '', 'term' => 'winter-2027'])
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Registration')
                // This is the whole path from `validate()` to the Vue form:
                // Laravel flashes, Inertia's middleware shares, and
                // provideFormErrors() hands the bag to every field below.
                ->where('errors.reason', 'Tell us why you need this override.')
                ->where('errors.advisor', 'Confirm that you have spoken with your advisor.')
            );
    }

    public function test_a_valid_submit_redirects_with_a_flash_message(): void
    {
        $this->followingRedirects()
            ->post('/override', [
                'course' => 'MAT 2010',
                'reason' => 'The section is the last prerequisite I need to graduate in April.',
                'term' => 'winter-2027',
                'advisor' => '1',
            ])
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('errors', [])
                ->where('flash.status', 'Your override request for MAT 2010 is with the registrar.')
            );
    }

    /* ---------------------------------------------------- the document */

    public function test_the_root_document_follows_the_operating_system_and_falls_back_to_light(): void
    {
        $html = $this->get('/')->assertOk()->getContent();

        // The pre-paint script is the only thing that decides the theme. An
        // explicit choice stored under wsu-theme always wins, but while none is
        // stored the page follows the OS preference, because someone who has
        // already set their machine to dark should not have to say so again.
        $this->assertStringContainsString("localStorage.getItem('wsu-theme')", $html);
        $this->assertStringContainsString('prefers-color-scheme', $html);

        // An unrecognised stored value is discarded and falls through to the
        // OS preference, not straight to light.
        $this->assertStringContainsString("stored !== 'wsu' &&", $html);

        // Inline and synchronous: a deferred module script means the page paints
        // light first and then flips for anyone who chose dark.
        $this->assertStringNotContainsString('defer', $html);
    }

    /**
     * The one landmark the contract records that no Vue component can supply.
     */
    public function test_the_root_document_declares_its_language_and_allows_zoom(): void
    {
        $html = $this->get('/')->assertOk()->getContent();

        $this->assertMatchesRegularExpression('/<html[^>]*\blang="en"/', $html);

        // Disabling zoom fails WCAG 1.4.4 and is the most common accessibility
        // defect in a mobile layout.
        $this->assertStringContainsString('content="width=device-width, initial-scale=1"', $html);
        $this->assertStringNotContainsString('user-scalable=no', $html);
        $this->assertStringNotContainsString('maximum-scale', $html);
    }

    public function test_the_document_title_comes_from_the_breadcrumb_trail(): void
    {
        $this->assertStringContainsString(
            '<title>Course Registration | Select courses</title>',
            $this->get('/')->assertOk()->getContent(),
        );

        $this->assertStringContainsString(
            '<title>Course Catalog | Computer Science</title>',
            $this->get('/catalog')->assertOk()->getContent(),
        );
    }
}
