<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use WSU\WayneUi\Facades\Breadcrumbs;

/**
 * The internal application template.
 *
 * The controller pushes a breadcrumb trail and returns page data. It never
 * mentions the bar, the sidebar, the heading or the document title: HandleWayneUi
 * reads the trail at render time and shares it, along with the application name,
 * the signed-in user, the navigation and the environment, under `wayneUi`.
 *
 * The trail is pushed here rather than in the middleware for the reason the
 * middleware documents: middleware runs before the controller, so a value read
 * there would always be the empty trail. HandleWayneUi shares closures, which
 * Inertia resolves after this method has run.
 */
final class CourseRegistrationController extends Controller
{
    private const SUMMARY = [
        ['label' => 'Credits enrolled', 'value' => 12],
        ['label' => 'Credits required', 'value' => 15],
        ['label' => 'Holds', 'value' => 1],
        ['label' => 'Waitlisted', 'value' => 2],
    ];

    private const COURSES = [
        ['course' => 'CSC 2110', 'title' => 'Computer Science I', 'credits' => 4, 'seats' => '12 of 40', 'status' => 'Open'],
        ['course' => 'MAT 2010', 'title' => 'Calculus I', 'credits' => 4, 'seats' => '0 of 35', 'status' => 'Closed'],
        ['course' => 'ENG 3050', 'title' => 'Technical Communication', 'credits' => 3, 'seats' => '4 of 25', 'status' => 'Waitlist'],
        ['course' => 'HIS 1300', 'title' => 'The American Experience', 'credits' => 3, 'seats' => '22 of 60', 'status' => 'Open'],
    ];

    private const TERMS = [
        ['value' => 'winter-2027', 'label' => 'Winter 2027'],
        ['value' => 'spring-summer-2027', 'label' => 'Spring/Summer 2027'],
        ['value' => 'fall-2027', 'label' => 'Fall 2027'],
    ];

    public function index(): Response
    {
        Breadcrumbs::push('Home', route('registration.index'))
            ->push('Registration', route('registration.index'))
            ->pushAsHeading('Select courses')
            ->setSubheading('Winter 2027, registration closes 8 November');

        return Inertia::render('Registration', [
            'summary' => self::SUMMARY,
            'courses' => self::COURSES,
            'terms' => self::TERMS,
        ]);
    }

    /**
     * Handle the override request.
     *
     * The failure path is the interesting one. `validate()` throws, Laravel
     * redirects back with the messages flashed, Inertia's middleware shares them
     * as `errors`, and Registration.vue publishes that bag once with
     * provideFormErrors(). Every field below finds its own message by name, so
     * no error prop is threaded through anything.
     */
    public function store(Request $request): RedirectResponse
    {
        $request->validate([
            'course' => ['required', 'string', 'max:16'],
            'reason' => ['required', 'string', 'min:20'],
            'term' => ['required', 'string', 'in:'.implode(',', array_column(self::TERMS, 'value'))],
            'advisor' => ['accepted'],
        ], [
            'reason.required' => 'Tell us why you need this override.',
            'reason.min' => 'Give the registrar at least 20 characters to work with.',
            'advisor.accepted' => 'Confirm that you have spoken with your advisor.',
        ]);

        return redirect()
            ->route('registration.index')
            ->with('status', 'Your override request for '.$request->string('course').' is with the registrar.');
    }
}
