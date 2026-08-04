<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;
use WSU\WayneUi\Facades\Breadcrumbs;

/**
 * The internal application template: a term's course list and an override form.
 *
 * The controller pushes the breadcrumb trail and nothing in the view mentions
 * it. `pushAsHeading` sets the last crumb and the <h1> from one string, so the
 * two cannot drift apart, and the shell derives the <title> from the same trail.
 */
final class CourseRegistrationController extends Controller
{
    /** The four figures above the table. */
    private const SUMMARY = [
        ['label' => 'Credits enrolled', 'value' => 12],
        ['label' => 'Credits required', 'value' => 15],
        ['label' => 'Holds', 'value' => 1],
        ['label' => 'Waitlisted', 'value' => 2],
    ];

    /** Stands in for the query a real application would run. */
    private const COURSES = [
        ['course' => 'CSC 2110', 'title' => 'Computer Science I', 'credits' => 4, 'seats' => '12 of 40', 'status' => 'Open'],
        ['course' => 'MAT 2010', 'title' => 'Calculus I', 'credits' => 4, 'seats' => '0 of 35', 'status' => 'Closed'],
        ['course' => 'ENG 3050', 'title' => 'Technical Communication', 'credits' => 3, 'seats' => '4 of 25', 'status' => 'Waitlist'],
        ['course' => 'HIS 1300', 'title' => 'The American Experience', 'credits' => 3, 'seats' => '22 of 60', 'status' => 'Open'],
    ];

    private const TERMS = [
        'winter-2027' => 'Winter 2027',
        'spring-summer-2027' => 'Spring/Summer 2027',
        'fall-2027' => 'Fall 2027',
    ];

    public function index(): View
    {
        // "Registration" carries no URL of its own: this demo has no landing
        // page for the section that is not also "Select courses", and a crumb
        // pointing at the same address as "Home" is either a mistake or a page
        // masquerading as three levels deep when it is two. The breadcrumb
        // component renders a crumb with a null URL as text, not a dead link.
        Breadcrumbs::push('Home', route('registration.index'))
            ->push('Registration')
            ->pushAsHeading('Select courses')
            ->setSubheading('Winter 2027, registration closes 8 November');

        return view('registration', [
            'summary' => self::SUMMARY,
            'courses' => self::COURSES,
            'terms' => self::TERMS,
        ]);
    }

    /**
     * Handle the override request.
     *
     * The only interesting part is the failure path. `validate()` throws, Laravel
     * redirects back with the messages in the session, and the WayneUI form
     * components pick them up on the next render without being told: the field
     * gets aria-invalid and an aria-describedby pointing at a message that has
     * an icon and words, and <x-wsu::form.error-summary> lists every failure at
     * the top of the form and takes focus.
     */
    public function store(Request $request): RedirectResponse
    {
        $request->validate([
            'course' => ['required', 'string', 'max:16'],
            'reason' => ['required', 'string', 'min:20'],
            'term' => ['required', 'string', 'in:'.implode(',', array_keys(self::TERMS))],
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
