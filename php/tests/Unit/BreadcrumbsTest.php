<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Config;
use WSU\WayneUi\Breadcrumbs;
use WSU\WayneUi\Crumb;
use WSU\WayneUi\Facades\Breadcrumbs as BreadcrumbsFacade;

/*
|--------------------------------------------------------------------------
| The breadcrumb rewrite
|--------------------------------------------------------------------------
|
| Every defect this file pins down was a real bug in WayneUI 1.x. The tests
| are grouped by defect and named after it, so a regression says which mistake
| has come back rather than only which assertion failed.
|
*/

beforeEach(function () {
    $this->breadcrumbs = app(Breadcrumbs::class);
});

/* ------------------------------------------------------------- the trail */

it('pushes crumbs in order and marks only the last as current', function () {
    $this->breadcrumbs
        ->push('Home', '/')
        ->push('Registration', '/registration')
        ->push('Select courses', '/registration/courses');

    $crumbs = $this->breadcrumbs->all();

    expect($crumbs)->toHaveCount(3)
        ->and(array_map(fn (Crumb $c) => $c->label, $crumbs))
        ->toBe(['Home', 'Registration', 'Select courses'])
        ->and(array_map(fn (Crumb $c) => $c->current, $crumbs))
        ->toBe([false, false, true]);
});

it('moves the current flag when another crumb is pushed', function () {
    $this->breadcrumbs->push('Home', '/');

    expect($this->breadcrumbs->all()[0]->current)->toBeTrue();

    $this->breadcrumbs->push('Registration', '/registration');

    expect($this->breadcrumbs->all()[0]->current)->toBeFalse()
        ->and($this->breadcrumbs->all()[1]->current)->toBeTrue();
});

it('keeps crumbs immutable. Deriving the current flag never rewrites what was stored', function () {
    $this->breadcrumbs->push('Home', '/');

    $stored = $this->breadcrumbs->raw()[0];

    $this->breadcrumbs->all();
    $this->breadcrumbs->all();

    expect($stored->current)->toBeFalse()
        ->and($this->breadcrumbs->raw()[0])->toBe($stored);
});

it('pops the last crumb', function () {
    $this->breadcrumbs->push('Home', '/')->push('Registration', '/registration');

    expect($this->breadcrumbs->pop()?->label)->toBe('Registration')
        ->and($this->breadcrumbs->count())->toBe(1);
});

it('exposes the trail as arrays for Inertia', function () {
    $this->breadcrumbs->push('Home', '/', 'home')->push('Registration', '/registration');

    expect($this->breadcrumbs->toArray())->toBe([
        ['label' => 'Home', 'url' => '/', 'icon' => 'home', 'current' => false],
        ['label' => 'Registration', 'url' => '/registration', 'icon' => null, 'current' => true],
    ]);
});

/* ----------------------------------------------------- 1.x DEFECT: title */

it('returns the title that was set, 1.x returned the subtitle instead', function () {
    // 1.x:  return (!empty(static::$title) ? static::$subTitle : config(...)) . getSubTitle();
    //                                        ^^^^^^^^^^^^^^^^^ the wrong property.
    // So setTitle() could never produce the title it was given.
    $this->breadcrumbs->setTitle('Course Registration');

    expect($this->breadcrumbs->getTitleBase())->toBe('Course Registration')
        ->and($this->breadcrumbs->getTitle())->toBe('Course Registration');
});

it('still returns the title that was set when a subtitle is also set', function () {
    $this->breadcrumbs
        ->setTitle('Course Registration')
        ->setSubtitle('Select courses');

    // The base is the title, not the subtitle, and the subtitle is appended
    // once, 1.x emitted the subtitle twice when it emitted anything at all.
    expect($this->breadcrumbs->getTitle())->toBe('Course Registration | Select courses');
});

it('falls back to the configured title, then to the application name', function () {
    expect($this->breadcrumbs->getTitleBase())->toBe('Course Registration');

    Config::set('wayne-ui.title', 'Registration Portal');

    expect($this->breadcrumbs->getTitleBase())->toBe('Registration Portal');
});

it('uses the last crumb as the subtitle when none was set', function () {
    $this->breadcrumbs->setTitle('Course Registration')->push('Home', '/')->push('Advising');

    expect($this->breadcrumbs->getSubtitle())->toBe('Advising')
        ->and($this->breadcrumbs->getTitle())->toBe('Course Registration | Advising');
});

it('does not repeat the title when the subtitle says the same thing', function () {
    $this->breadcrumbs->setTitle('Advising')->push('Advising');

    expect($this->breadcrumbs->getTitle())->toBe('Advising');
});

it('honours a configured separator', function () {
    Config::set('wayne-ui.title_separator', ' | ');

    $this->breadcrumbs->setTitle('Course Registration')->setSubtitle('Advising');

    expect($this->breadcrumbs->getTitle())->toBe('Course Registration | Advising');
});

it('treats an empty or whitespace title as unset', function () {
    $this->breadcrumbs->setTitle('   ');

    expect($this->breadcrumbs->getTitleBase())->toBe('Course Registration');
});

/* ----------------------------------------------------------- the heading */

it('derives the heading from the last crumb and lets it be overridden', function () {
    $this->breadcrumbs->push('Home', '/')->push('Select courses');

    expect($this->breadcrumbs->getHeading())->toBe('Select courses');

    $this->breadcrumbs->setHeading('Choose your courses');

    expect($this->breadcrumbs->getHeading())->toBe('Choose your courses');
});

it('pushes a crumb as the heading in one call', function () {
    $this->breadcrumbs->pushAsHeading('Select courses', '/courses');

    expect($this->breadcrumbs->getHeading())->toBe('Select courses')
        ->and($this->breadcrumbs->count())->toBe(1);
});

it('suppresses a subheading that only repeats the heading', function () {
    $this->breadcrumbs->setHeading('Advising')->setSubheading('Advising');

    expect($this->breadcrumbs->getSubheading())->toBeNull();

    $this->breadcrumbs->setSubheading('Winter 2027');

    expect($this->breadcrumbs->getSubheading())->toBe('Winter 2027');
});

/* --------------------------------------------------- 1.x DEFECT: render */

it('renders the same markup every time, 1.x destroyed the trail on render', function () {
    // 1.x's breadcrumb view ran array_shift() on the static array it was handed,
    // so the second render was one crumb shorter than the first.
    $this->breadcrumbs
        ->push('Home', '/')
        ->push('Registration', '/registration')
        ->push('Select courses');

    $first = (string) $this->breadcrumbs->render();
    $second = (string) $this->breadcrumbs->render();
    $third = (string) $this->breadcrumbs->render();

    expect($second)->toBe($first)
        ->and($third)->toBe($first)
        ->and($first)->toContain('Home', 'Registration', 'Select courses')
        ->and($this->breadcrumbs->count())->toBe(3);
});

it('renders nothing at all when the trail is empty', function () {
    expect((string) $this->breadcrumbs->render())->toBe('');
});

it('renders links for every crumb but the last, which is marked as the current page', function () {
    $this->breadcrumbs->push('Home', '/')->push('Select courses', '/courses');

    $html = (string) $this->breadcrumbs->render();

    expect($html)
        ->toContain('<nav class="wsu-breadcrumbs" aria-label="Breadcrumb">')
        ->toContain('class="wsu-breadcrumbs__link" href="/"')
        ->toContain('aria-current="page"')
        // The last crumb is not a link even though it has a URL.
        ->not->toContain('href="/courses"');
});

/* --------------------------------------------------- request-scoped state */

it('is a single instance within a request', function () {
    expect(app(Breadcrumbs::class))->toBe(app(Breadcrumbs::class));
});

it('is a scoped binding, so Octane flushes it between requests', function () {
    // 1.x held the trail in static properties, which survive the request under
    // any persistent worker. One user could be shown the previous user's title.
    app(Breadcrumbs::class)->push('Leaked');

    app()->forgetScopedInstances();

    expect(app(Breadcrumbs::class)->isEmpty())->toBeTrue();
});

it('resolves the facade to the same request-scoped instance', function () {
    BreadcrumbsFacade::push('Home', '/');

    expect(app(Breadcrumbs::class)->count())->toBe(1)
        ->and(BreadcrumbsFacade::getFacadeRoot())->toBe(app(Breadcrumbs::class));
});

it('clears everything', function () {
    $this->breadcrumbs->push('Home', '/')->setTitle('X')->setHeading('Y')->setSubtitle('Z');

    $this->breadcrumbs->clear();

    expect($this->breadcrumbs->isEmpty())->toBeTrue()
        ->and($this->breadcrumbs->getTitleBase())->toBe('Course Registration')
        ->and($this->breadcrumbs->getHeading())->toBeNull();
});

/* --------------------------------------------------------- the value object */

it('builds crumbs from objects, arrays and bare strings', function () {
    expect(Crumb::from('Home')->label)->toBe('Home')
        ->and(Crumb::from(['label' => 'Home', 'url' => '/'])->url)->toBe('/')
        ->and(Crumb::from(['name' => 'Home'])->label)->toBe('Home');

    $crumb = new Crumb('Home', '/');

    expect(Crumb::from($crumb))->toBe($crumb);
});

it('returns a new crumb rather than mutating when flagged as current', function () {
    $crumb = new Crumb('Home', '/');
    $current = $crumb->asCurrent();

    expect($current)->not->toBe($crumb)
        ->and($crumb->current)->toBeFalse()
        ->and($current->current)->toBeTrue()
        ->and($current->url)->toBe('/');
});
